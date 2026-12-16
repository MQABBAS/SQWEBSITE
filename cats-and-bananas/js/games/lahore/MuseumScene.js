// 🏛️ The Lahore Museum treasure hunt. The guide, Miss Rubina, shows you a picture list; find
// the 8 treasures hidden among the halls (drag or use the arrows to walk along the gallery, tap a
// treasure to find it). Each one is a sticker for your book. The big green cannon waits outside.
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { Save } from '../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';
import { learnPhrase } from '../../world/Talk.js';
import { lahoreSave } from '../../world/FoodUI.js';

const RUBINA = { pitch: 1.2, speed: 1, flavour: 'soft' };
// the treasures (all shown kindly: pots, coins, toys and art from long ago)
export const TREASURES = [
  { id: 'pot', icon: '🏺', name: 'a painted pot' }, { id: 'coin', icon: '🪙', name: 'an old gold coin' }, { id: 'scroll', icon: '📜', name: 'a poem scroll' },
  { id: 'crown', icon: '👑', name: 'a jewelled crown' }, { id: 'toy', icon: '🐎', name: 'a clay toy horse' }, { id: 'lamp', icon: '🪔', name: 'an oil lamp' },
  { id: 'gem', icon: '💎', name: 'a big blue jewel' }, { id: 'drum', icon: '🥁', name: 'a little drum' }, { id: 'map', icon: '🧭', name: 'a sailor’s compass' },
  { id: 'elephant', icon: '🐘', name: 'a carved elephant' }, { id: 'tile', icon: '🔷', name: 'a blue tile' }, { id: 'book', icon: '📖', name: 'a painted book' },
];
const DECOYS = ['🖼️', '🪑', '🧱', '🪴', '🗝️', '🧺', '🪵', '⚱️'];
const HALL = 2400;   // how long the gallery is

export class MuseumScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Lahore Museum'; this.icon = '🏛️'; this.gameId = 'museum'; this.sceneName = 'museum'; this.hint = 'Find the treasures on your list! Drag to walk along the halls.'; }
  async start() {
    this.pops = new Pops();
    let k = (Date.now() / 86400000) | 0;   // a new mix each day
    const r = () => { k = (k * 9301 + 49297) % 233280; return k / 233280; };
    const pick = [...TREASURES].sort(() => r() - 0.5).slice(0, this.little ? 5 : 8);
    this.want = pick.map(t => t.id); this.found = [];
    this.items = [];
    const slots = []; for (let i = 0; i < 22; i++) slots.push(140 + i * (HALL - 280) / 21);
    slots.sort(() => r() - 0.5);
    pick.forEach((t, i) => this.items.push({ ...t, x: slots[i], y: 0.38 + r() * 0.3, real: true }));
    for (let i = pick.length; i < slots.length; i++) this.items.push({ icon: DECOYS[i % DECOYS.length], x: slots[i], y: 0.38 + r() * 0.3 });
    this.scroll = 0; this.vel = 0; this.timer = 0;
    this.say(`0 of ${this.want.length} found`);
    Voice.say('Khush aamdeed! Welcome to the museum!', RUBINA);
    learnPhrase('ur', 'khushamdeed', { quiet: true });
    this.pops.add('Outside: the giant green cannon! 💚', this.game.view.w / 2, 150, '#fff', 22);
    this.btns = [];
  }
  get list() { return this.want.filter(id => !this.found.includes(id)).slice(0, 3); }
  onDown(p) { if (!p) { this.vel = 400; return; } this.dragX = p.x; this.dragS = this.scroll; this.moved = 0; }
  onDrag(p) { if (this.dragX == null) return; const d = p.x - this.dragX; this.moved = Math.max(this.moved, Math.abs(d)); this.scroll = Math.max(0, Math.min(HALL - this.game.view.w, this.dragS - d)); }
  onUp(p) {
    const tap = this.dragX != null && this.moved < 12; this.dragX = null;
    if (!tap || !p || this.done) return;
    this.tapAt(p.x + this.scroll, p.y);
  }
  tapAt(wx, y) {
    const { h } = this.game.view;
    const it = this.items.find(i => !i.got && Math.abs(i.x - wx) < 46 && Math.abs(i.y * h - y) < 52);
    if (!it) return;
    if (it.real && this.want.includes(it.id)) {
      it.got = true; this.found.push(it.id);
      Audio.sfx('chime'); this.pops.add(`${it.icon} ${it.name}!`, it.x - this.scroll, it.y * h - 60, '#FFE06B', 24);
      const st = lahoreSave(); (st.museum ||= []); if (!st.museum.includes(it.id)) st.museum.push(it.id); Save.write();
      this.say(`${this.found.length} of ${this.want.length} found`);
      if (this.found.length === 3) { Voice.say('Bohat acha!', RUBINA); learnPhrase('ur', 'bohatacha', { quiet: true }); }
      if (this.found.length >= this.want.length) setTimeout(() => this.end(), 700);
    } else { Audio.sfx('boop'); this.pops.add(it.real ? 'Not on your list… yet!' : 'Hmm, not a treasure', it.x - this.scroll, it.y * h - 60, '#fff', 18); }
  }
  // a test / keyboard helper: walk to the next treasure on the list
  hintNext() { const it = this.items.find(i => i.real && !i.got && i.id === this.list[0]); if (it) this.scroll = Math.max(0, Math.min(HALL - this.game.view.w, it.x - this.game.view.w / 2)); return it; }
  end() {
    const s = this.timer, stars = this.little || s < 70 ? 3 : s < 130 ? 2 : 1;
    Voice.say('Shabash! You found them all!', RUBINA);
    this.finish({ stars, title: '🏛️ Treasure hunter!', quest: 'museum', lines: [`You found all ${this.want.length} treasures in ${Math.round(s)} seconds.`, `📒 Museum stickers: ${lahoreSave().museum.length} of ${TREASURES.length}`, 'Miss Rubina: “Bohat acha! Come back tomorrow: we move things around!”'] });
  }
  update(dt) {
    super.update(dt);
    if (!this.done) this.timer += dt;
    if (this.vel) { this.scroll = Math.max(0, Math.min(HALL - this.game.view.w, this.scroll + this.vel * dt)); this.vel *= 0.9; if (Math.abs(this.vel) < 5) this.vel = 0; }
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, sx = this.scroll;
    // walls, arches and a tiled floor
    ctx.fillStyle = '#F6E9D4'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(-sx, 0); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    for (let x = 0; x < HALL; x += 300) {
      ctx.fillStyle = '#E7CFA8'; ctx.beginPath(); ctx.moveTo(x + 40, h * 0.82); ctx.lineTo(x + 40, h * 0.3); ctx.quadraticCurveTo(x + 150, h * 0.12, x + 260, h * 0.3); ctx.lineTo(x + 260, h * 0.82); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#C9573E'; ctx.fillRect(x, h * 0.2, 30, h * 0.62); ctx.strokeRect(x, h * 0.2, 30, h * 0.62);
      text(ctx, ['Old Lahore', 'Coins & Jewels', 'Toys of Long Ago', 'Art & Books', 'Music', 'Tiles', 'Maps', 'Animals'][(x / 300) % 8], x + 150, h * 0.2, { size: 16, color: '#7A3B2A', stroke: null });
    }
    ctx.fillStyle = '#B88A5A'; ctx.fillRect(0, h * 0.82, HALL, h * 0.18);
    for (let x = 0; x < HALL; x += 60) { ctx.fillStyle = (x / 60) % 2 ? '#A47A4D' : '#C49A6A'; ctx.fillRect(x, h * 0.82, 60, 14); }
    // display stands with things on them
    for (const it of this.items) {
      const y = it.y * h;
      ctx.fillStyle = '#FFFDF6'; rr(ctx, it.x - 34, y + 22, 68, h * 0.82 - y - 22, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(190,230,255,.35)'; rr(ctx, it.x - 38, y - 40, 76, 62, 8); ctx.fill(); ctx.stroke();
      if (!it.got) { ctx.font = '40px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.icon, it.x, y - 8 + Math.sin(t * 2 + it.x) * 1.5); }
      else text(ctx, '✓', it.x, y - 8, { size: 34, color: '#7FD17A' });
    }
    ctx.restore();
    // the picture list
    const L = this.list;
    ctx.fillStyle = 'rgba(255,248,234,.95)'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, w / 2 - 150, 56, 300, 58, 14); ctx.fill(); ctx.stroke();
    text(ctx, 'Find:', w / 2 - 110, 85, { size: 18, color: '#7A3B2A', stroke: null });
    L.forEach((id, i) => { const tr = TREASURES.find(o => o.id === id); ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(tr.icon, w / 2 - 40 + i * 70, 86); });
    // progress along the hall
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(40, h - 20, w - 80, 6); ctx.fillStyle = '#C9573E'; ctx.fillRect(40 + (w - 80) * sx / HALL, h - 22, (w - 80) * w / HALL, 10);
    text(ctx, '⬅ drag ➡', w / 2, h - 38, { size: 14, color: '#7A3B2A', stroke: null });
    this.pops.draw(ctx, 1 / 60, text);
  }
}
