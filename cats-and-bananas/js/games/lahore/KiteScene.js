// 🪁 Kite flying in Iqbal Park (side view). Hold to pull the string (the kite climbs), let go
// to give it string (it drifts down and along). Catch stars and bananas on the wind, and in a
// friendly "string against string" game, cross a rival kite's string to win it: "Bo kata!"
// Cotton string only, in the open park, never from roofs.
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { OUTLINE as OUT, ell, text, star, cloud, banana } from '../../core/Renderer.js';
import { lahoreSave } from '../../world/FoodUI.js';
import { Save } from '../../core/Save.js';

const COLORS = { red: '#E25C5C', yellow: '#FFD84D', green: '#2E8B57', rainbow: '#B79CFF' };
const TIME = 45;

export class KiteScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Kites in Iqbal Park'; this.icon = '🪁'; this.gameId = 'kite'; this.sceneName = 'kite'; this.song = 'lahore'; this.hint = 'Hold to pull the string (up), let go to drift down. Catch ⭐ and 🍌!';
    if (d?.cup) { this.title = 'The Park Kite Cup'; this.icon = '🏆'; this.gameId = 'kitecup'; this.hint = 'The friendly cup: cross the other kites’ strings to win them (hold = up). Cotton string only!'; } }
  async start() {
    const { w, h } = this.game.view;
    this.cup = !!this.data?.cup;
    this.pops = new Pops(); this.left = (this.little ? 60 : TIME) + (this.cup ? 15 : 0); this.score = 0; this.cuts = 0;
    this.k = { x: w * 0.35, y: h * 0.5, vx: 0, vy: 0 };
    this.color = COLORS[lahoreSave().kite] || COLORS.red;
    // your own painted kite from Bilal's shop
    if (lahoreSave().kite === 'mine' && lahoreSave().kiteArt) { this.art = new Image(); this.art.src = lahoreSave().kiteArt; }
    this.things = []; this.spawnT = 0; this.wind = 0;
    this.rivals = [0, 1, 2].map(i => ({ x: w * (0.55 + i * 0.15), y: h * (0.25 + i * 0.12), c: ['#3FAE5A', '#5BC0FF', '#FF8A3D'][i], p: i * 2, cut: false, vy: 0, anchor: w * (0.75 + i * 0.1) }));
    this.say(`⏱️ ${Math.ceil(this.left)}s`);
  }
  update(dt) {
    super.update(dt);
    if (this.done) return;
    const { w, h } = this.game.view, k = this.k;
    this.left -= dt; this.say(`⏱️ ${Math.max(0, Math.ceil(this.left))}s · ⭐ ${this.score}`);
    if (this.left <= 0) return this.end();
    // the wind gusts left and right; pulling climbs into it
    this.wind = Math.sin(this.t * 0.6) * 40 + Math.sin(this.t * 1.7) * 20;
    k.vy += (this.down ? -420 : 220) * dt; k.vy *= 0.94;
    k.vx += ((this.down ? -30 : 60) + this.wind) * dt; k.vx *= 0.95;
    k.x = Math.max(w * 0.12, Math.min(w * 0.9, k.x + k.vx * dt)); k.y = Math.max(70, Math.min(h * 0.8, k.y + k.vy * dt));
    if (k.y >= h * 0.8 && !this.little) { k.vy = -200; this.pops.add('Whoa! Pull up!', k.x, k.y - 40); }
    // bananas and stars blowing past
    if ((this.spawnT -= dt) <= 0) { this.spawnT = 0.7 + Math.random() * 0.6; const st = Math.random() < 0.35; this.things.push({ x: w + 30, y: 90 + Math.random() * (h * 0.6), st, v: 90 + Math.random() * 60, got: false }); }
    for (const o of this.things) {
      o.x -= o.v * dt; o.y += Math.sin(this.t * 3 + o.v) * 0.6;
      if (!o.got && Math.hypot(o.x - k.x, o.y - k.y) < (this.little ? 50 : 36)) { o.got = true; this.score += o.st ? 2 : 1; Audio.sfx(o.st ? 'twinkle' : 'coin'); this.pops.add(o.st ? '+2 ⭐' : '+1 🍌', o.x, o.y, '#FFE06B', 24); }
    }
    this.things = this.things.filter(o => o.x > -40 && !o.got);
    // rival kites: their string goes down to the right; cross it to win the kite (cotton string, all safe)
    for (const r of this.rivals) {
      if (r.cut) { r.y += (r.vy += 30 * dt) * dt; r.x -= 40 * dt; continue; }
      r.x += Math.sin(this.t * 0.8 + r.p) * 30 * dt; r.y += Math.cos(this.t * 0.6 + r.p) * 20 * dt;
      // does my string (from the bottom-left hand to my kite) cross theirs (from bottom-right to their kite)?
      if (cross({ x: w * 0.12, y: h }, k, { x: r.anchor, y: h }, r) && this.t > 3) {
        r.cut = true; r.vy = 0; this.cuts++; this.score += 3;
        Audio.sfx('whoosh'); Voice.say('Bo kata!', { pitch: 1.3, speed: 1.2, flavour: 'bubbly' });
        this.pops.add('BO KATA! +3', r.x, r.y, '#FFE06B', 34);
      }
    }
    if (this.rivals.every(r => r.cut && r.y > h + 50)) this.rivals.forEach((r, i) => { r.cut = false; r.y = h * (0.2 + i * 0.12); r.x = w * (0.6 + i * 0.12); });
  }
  end() {
    if (this.cup) return this.endCup();
    const s = this.score, stars = s >= 24 ? 3 : s >= 12 ? 2 : 1;
    this.finish({ stars, title: stars === 3 ? '🪁 Kite champion!' : '🪁 What a flight!', quest: 'kite',
      lines: [`You caught ${s} points of stars and bananas.`, this.cuts ? `“Bo kata!” You won ${this.cuts} kite${this.cuts > 1 ? 's' : ''} in the friendly string game!` : 'Tip: cross a rival kite’s string to win it!'] });
  }
  // 🏆 the cup: three friendly teams, scored by kites won (string against string, nobody gets hurt)
  endCup() {
    const c = this.cuts, stars = c >= (this.little ? 4 : 6) ? 3 : c >= (this.little ? 2 : 3) ? 2 : 1;
    const st = lahoreSave(); st.kiteCup = Math.max(st.kiteCup || 0, c); if (stars === 3) st.kiteCupWon = true; Save.write();
    this.finish({ stars, title: stars === 3 ? '🏆 You won the Park Kite Cup!' : '🪁 A great cup flight!', quest: 'kitecup',
      lines: [`You won ${c} kite${c === 1 ? '' : 's'} from the Green Parrots, Blue Skies and Orange Mangoes teams.`, 'Bilal: “Remember: cotton string, open park, never from a roof. Shabash!”'] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, k = this.k;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7EC8F2'); g.addColorStop(1, '#D9F0FF'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) cloud(ctx, ((i * 260 - t * (14 + i * 3)) % (w + 300) + w + 300) % (w + 300) - 150, 60 + i * 40, 0.8 + (i % 2) * 0.3);
    // Minar-e-Pakistan far away, trees and the park grass
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    const mx = w * 0.82, gy = h * 0.86;
    ctx.fillStyle = '#F4F1EA'; ctx.beginPath(); ctx.moveTo(mx - 16, gy); ctx.lineTo(mx - 8, gy - 220); ctx.lineTo(mx + 8, gy - 220); ctx.lineTo(mx + 16, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx - 10, gy - 220); ctx.quadraticCurveTo(mx, gy - 260, mx + 10, gy - 220); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E8E3D8'; ctx.beginPath(); ctx.moveTo(mx - 60, gy); ctx.lineTo(mx - 30, gy - 40); ctx.lineTo(mx + 30, gy - 40); ctx.lineTo(mx + 60, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 6; i++) { ctx.fillStyle = '#4FA84A'; ell(ctx, 60 + i * 150, gy - 20, 50, 40); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#7FD17A'; ctx.fillRect(0, gy, w, h - gy); ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    // bananas and stars
    for (const o of this.things) { if (o.st) star(ctx, o.x, o.y, 16, '#FFD84D'); else banana(ctx, o.x, o.y, 0.6, Math.sin(t * 3 + o.v) * 0.3); }
    // rival kites with their strings
    for (const r of this.rivals) {
      if (!r.cut) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(r.anchor, h); ctx.quadraticCurveTo(r.anchor - 30, (r.y + h) / 2, r.x, r.y + 18); ctx.stroke(); }
      kite(ctx, r.x, r.y, r.c, t, r.cut ? 0.8 : 0.15, 0.8);
    }
    // your string (from you on the grass) and your kite
    const hx = w * 0.12, hy = h * 0.93;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx, hy - 30); ctx.quadraticCurveTo(hx + (k.x - hx) * 0.6, (k.y + hy) / 2 + (this.down ? -10 : 40), k.x, k.y + 22); ctx.stroke();
    kite(ctx, k.x, k.y, this.color, t, k.vx * 0.003, 1.2, this.art);
    ctx.font = '44px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(this.down ? '🙌' : '🧍', hx, hy + 10);
    text(ctx, this.wind > 10 ? '💨 →' : this.wind < -10 ? '← 💨' : '', w / 2, 40, { size: 22 });
    this.pops.draw(ctx, 1 / 60, text);
  }
}

// a diamond paper kite with a cross stick and a fluttering tail
function kite(ctx, x, y, c, t, rot, s, art) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot + Math.sin(t * 3 + x * 0.01) * 0.08); ctx.scale(s, s);
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.fillStyle = c;
  ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(18, 0); ctx.lineTo(0, 24); ctx.lineTo(-18, 0); ctx.closePath(); ctx.fill();
  if (art?.complete && art.naturalWidth) { ctx.save(); ctx.clip(); ctx.drawImage(art, -25, -25, 50, 50); ctx.restore(); }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(18, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, 24); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.stroke();
  ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 24); for (let i = 1; i < 7; i++) ctx.lineTo(Math.sin(t * 6 + i) * 5, 24 + i * 7); ctx.stroke();
  ctx.restore();
}
// do segments a-b and c-d cross?
function cross(a, b, c, d) {
  const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
}
