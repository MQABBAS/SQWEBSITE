// ⛵ Paper-boat races on the canal. Fold your boat (one tap), then race three other boats down
// the canal: drag (or use ← →) to steer round floating leaves and ducks, and catch the little
// breezes for a puff of speed. First to the bridge wins!
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Input } from '../../core/Input.js';
import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';

const LEN = 5200;
const RIVALS = [{ name: 'Ali', col: '#FF6B6B' }, { name: 'Zainab', col: '#5BC0FF' }, { name: 'Omar', col: '#7FD17A' }];

export class BoatScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Paper-Boat Races'; this.icon = '⛵'; this.gameId = 'boats'; this.sceneName = 'boats'; this.hint = 'Tap to fold your paper boat!'; }
  async start() {
    this.pops = new Pops(); this.state = 'fold'; this.folds = 0; this.me = { x: 0.5, y: 0, v: 0, bump: 0 };
    this.rivals = RIVALS.map((r, i) => ({ ...r, x: 0.2 + i * 0.3, y: 0, v: 0, base: (this.little ? 95 : this.pro ? 150 : 125) + i * 6 }));
    let k = 7; const rnd = () => { k = (k * 9301 + 49297) % 233280; return k / 233280; };
    this.things = []; for (let y = 500; y < LEN - 300; y += 170 + rnd() * 120) this.things.push({ y, x: 0.12 + rnd() * 0.76, kind: rnd() < 0.3 ? 'breeze' : rnd() < 0.5 ? 'duck' : 'leaf' });
    this.say('Fold your boat!');
  }
  onDown(p) {
    if (this.state === 'fold') { this.folds++; Audio.sfx('click'); if (this.folds >= 3) { this.state = 'ready'; this.tip('Drag left and right to steer!'); this.count = 3; Audio.sfx('boop'); } return; }
    if (p) this.aim = p.x / this.game.view.w;
  }
  onDrag(p) { if (this.state === 'race') this.aim = p.x / this.game.view.w; }
  onUp() { this.aim = null; }
  update(dt) {
    super.update(dt);
    if (this.done) return;
    if (this.state === 'ready') { this.count -= dt; if (this.count <= 0) { this.state = 'race'; Audio.sfx('whoosh'); this.say('Go go go! ⛵'); } return; }
    if (this.state !== 'race') return;
    const m = this.me, d = Input.dir;
    let steer = (d.right ? 1 : 0) - (d.left ? 1 : 0);
    if (this.aim != null) steer = Math.max(-1, Math.min(1, (this.aim - m.x) * 6));
    m.x = Math.max(0.08, Math.min(0.92, m.x + steer * dt * 0.7));
    m.bump = Math.max(0, m.bump - dt); m.puff = Math.max(0, (m.puff || 0) - dt);
    m.v = (this.little ? 150 : 160) * (m.bump > 0 ? 0.4 : 1) * (m.puff > 0 ? 1.7 : 1);
    m.y += m.v * dt;
    for (const o of this.things) {
      if (o.hit || Math.abs(o.y - m.y) > 26 || Math.abs(o.x - m.x) > 0.07) continue;
      o.hit = true;
      if (o.kind === 'breeze') { m.puff = 1.6; Audio.sfx('whoosh'); this.pops.add('Whoosh! 💨', this.game.view.w * m.x, this.game.view.h * 0.6, '#BFE9FF', 24); }
      else if (!this.little || o.kind === 'leaf') { m.bump = o.kind === 'duck' ? 0.9 : 0.6; Audio.sfx(o.kind === 'duck' ? 'bawk' : 'boop'); this.pops.add(o.kind === 'duck' ? 'Quack! 🦆' : 'Bump! 🍂', this.game.view.w * m.x, this.game.view.h * 0.6, '#fff', 22); }
    }
    for (const r of this.rivals) { r.v = r.base + Math.sin(this.t * 0.7 + r.x * 9) * 25; r.y = Math.min(LEN, r.y + r.v * dt); r.x += Math.sin(this.t + r.base) * dt * 0.05; }
    const place = 1 + this.rivals.filter(r => r.y > m.y).length;
    this.say(`⛵ ${['1st!', '2nd', '3rd', '4th'][place - 1]} · ${Math.round(Math.min(1, m.y / LEN) * 100)}%`);
    if (m.y >= LEN) this.end(place);
  }
  end(place) {
    this.state = 'end';
    const stars = place === 1 ? 3 : place === 2 ? 2 : 1;
    this.finish({ stars, title: place === 1 ? '⛵ You won the race!' : '⛵ What a race!', quest: 'boats', lines: [`You came ${['1st 🥇', '2nd 🥈', '3rd 🥉', '4th'][place - 1]}!`, place === 1 ? 'Ali: “Shabash! Your boat is the fastest on the canal!”' : 'Zainab: “Race again? Catch the breezes 💨!”'] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, m = this.me, cam = m.y - h * 0.25;
    // banks, railings and the water
    ctx.fillStyle = '#9BD46F'; ctx.fillRect(0, 0, w, h);
    const x0 = w * 0.1, ww = w * 0.8;
    ctx.fillStyle = '#C9B48E'; ctx.fillRect(x0 - 16, 0, ww + 32, h);
    ctx.fillStyle = '#4FA9D6'; ctx.fillRect(x0, 0, ww, h);
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
    for (let y = -((cam * 1) % 60); y < h; y += 60) { ctx.beginPath(); ctx.moveTo(x0 + 20 + ((y + cam) * 7 % 200), h - y); ctx.quadraticCurveTo(x0 + 60 + ((y + cam) * 7 % 200), h - y - 8, x0 + 100 + ((y + cam) * 7 % 200), h - y); ctx.stroke(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    for (let y = -((cam) % 80); y < h; y += 80) { ctx.fillStyle = '#3F9150'; ell(ctx, x0 - 40, h - y, 22, 22); ctx.fill(); ell(ctx, x0 + ww + 40, h - y - 40, 22, 22); ctx.fill(); }
    const sy = wy => h - (wy - cam);
    // the finish bridge
    const by = sy(LEN); if (by > -60 && by < h + 60) { ctx.fillStyle = '#C9573E'; ctx.fillRect(x0 - 30, by - 40, ww + 60, 40); ctx.strokeRect(x0 - 30, by - 40, ww + 60, 40); text(ctx, '🏁 FINISH', w / 2, by - 20, { size: 20 }); }
    // floating things
    for (const o of this.things) { const y = sy(o.y); if (y < -40 || y > h + 40 || (o.hit && o.kind === 'breeze')) continue; ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.globalAlpha = o.hit ? 0.4 : 1; ctx.fillText(o.kind === 'breeze' ? '💨' : o.kind === 'duck' ? '🦆' : '🍂', x0 + o.x * ww, y + Math.sin(t * 2 + o.y) * 3); ctx.globalAlpha = 1; }
    // the boats
    const boat = (x, y, col, me) => { ctx.save(); ctx.translate(x0 + x * ww, y); ctx.rotate(Math.sin(t * 3 + x * 9) * 0.08); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-26, -4); ctx.lineTo(26, -4); ctx.lineTo(16, 12); ctx.lineTo(-16, 12); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(0, -34); ctx.lineTo(14, -4); ctx.closePath(); ctx.fill(); ctx.stroke(); if (me) { ctx.fillStyle = '#FFD84D'; ell(ctx, 0, -46, 6, 6); ctx.fill(); } ctx.restore(); };
    for (const r of this.rivals) { const y = sy(r.y); if (y > -60 && y < h + 60) { boat(r.x, y, r.col, false); text(ctx, r.name, x0 + r.x * ww, y + 28, { size: 13 }); } }
    if (this.state !== 'fold') boat(m.x, sy(m.y), '#FFFFFF', true);
    if (this.state === 'fold') {
      ctx.fillStyle = '#FFFFFF'; const f = this.folds;
      ctx.save(); ctx.translate(w / 2, h / 2); ctx.beginPath();
      if (f === 0) ctx.rect(-70, -50, 140, 100); else if (f === 1) { ctx.moveTo(-70, 40); ctx.lineTo(0, -50); ctx.lineTo(70, 40); ctx.closePath(); } else { ctx.moveTo(-70, 0); ctx.lineTo(70, 0); ctx.lineTo(45, 30); ctx.lineTo(-45, 30); ctx.closePath(); ctx.moveTo(-30, 0); ctx.lineTo(0, -55); ctx.lineTo(30, 0); }
      ctx.fill(); ctx.stroke(); ctx.restore();
      text(ctx, `Tap to fold! (${f}/3)`, w / 2, h / 2 + 90, { size: 22 });
    }
    if (this.state === 'ready') text(ctx, `${Math.ceil(this.count)}`, w / 2, h * 0.4, { size: 80 });
    this.pops.draw(ctx, 1 / 60, text);
  }
}
