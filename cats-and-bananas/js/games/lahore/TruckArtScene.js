// 🎨 Truck art with Sana: paint the back panel of a rickshaw in the bright Pakistani truck-art
// style. Pick a background, stamp flowers, peacocks, eyes and stars, add a border of chains and
// bells. Your panel is saved, and the rickshaws you ride in Lahore show it off.
import { MiniScene } from './Mini.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { OUTLINE as OUT, rr, text } from '../../core/Renderer.js';
import { lahoreSave } from '../../world/FoodUI.js';

export const STAMPS = ['🌸', '🦚', '👁️', '⭐', '❤️', '🌼', '🐟', '🦜', '🌙', '🏵️'];
export const BGS = ['#E25C5C', '#FFD84D', '#2E8B57', '#2B5FAF', '#FF8FB1', '#7A2E8C'];
const BORDERS = ['none', 'chain', 'bells', 'dots'];

export class TruckArtScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Truck Art with Sana'; this.icon = '🎨'; this.gameId = 'truckart'; this.sceneName = 'truckart'; this.hint = 'Pick a stamp, then tap the panel to paint!'; }
  async start() {
    const old = lahoreSave().art;
    this.art = old ? structuredClone(old) : { bg: '#2B5FAF', border: 'chain', stamps: [] };
    this.pick = '🌸'; this.size = 1;
    this.tools();
    Voice.say('Rang hi rang!', { pitch: 1.2, speed: 1.1, flavour: 'bubbly' });
  }
  tools() {
    const box = document.createElement('div'); box.className = 'ta-tools';
    box.innerHTML = `<div class="ta-row">${STAMPS.map(s => `<button class="ta-st ${s === this.pick ? 'on' : ''}" data-a="st" data-s="${s}">${s}</button>`).join('')}</div>
      <div class="ta-row">${BGS.map(c => `<button class="ta-bg" data-a="bg" data-c="${c}" style="background:${c}" aria-label="Background colour"></button>`).join('')}
      <button class="btn small" data-a="border">⛓️ Border</button><button class="btn small" data-a="size">🔍 Size</button><button class="btn small ghost" data-a="undo">↩️</button><button class="btn small green" data-a="done">✅ Done</button></div>`;
    this.hud.appendChild(box);
  }
  onButton(a, b) {
    if (a === 'st') { this.pick = b.dataset.s; this.hud.querySelectorAll('.ta-st').forEach(x => x.classList.toggle('on', x === b)); Audio.sfx('boop'); }
    if (a === 'bg') { this.art.bg = b.dataset.c; Audio.sfx('colour'); }
    if (a === 'border') { this.art.border = BORDERS[(BORDERS.indexOf(this.art.border) + 1) % BORDERS.length]; Audio.sfx('clank'); }
    if (a === 'size') { this.size = this.size >= 1.6 ? 0.7 : this.size + 0.3; Audio.sfx('boop'); }
    if (a === 'undo') { this.art.stamps.pop(); Audio.sfx('pop'); }
    if (a === 'done') this.save();
  }
  get panel() { const { w, h } = this.game.view; const pw = Math.min(560, w * 0.6), ph = Math.min(300, h * 0.55); return { x: w / 2 - pw / 2, y: 70, w: pw, h: ph }; }
  onDown(p) {
    if (this.done) return;
    const P = this.panel;
    if (!p) { p = { x: P.x + 40 + Math.random() * (P.w - 80), y: P.y + 40 + Math.random() * (P.h - 80) }; }   // keyboard: stamp somewhere
    if (p.x < P.x || p.x > P.x + P.w || p.y < P.y || p.y > P.y + P.h) return;
    if (this.art.stamps.length >= 60) return;
    this.art.stamps.push({ s: this.pick, x: (p.x - P.x) / P.w, y: (p.y - P.y) / P.h, z: this.size });
    Audio.sfx('tap');
  }
  save() {
    if (this.art.stamps.length < 3) { Audio.sfx('oops'); this.tip('Add at least 3 stamps first!'); return; }
    lahoreSave().art = this.art; Save.write();
    const n = this.art.stamps.length, kinds = new Set(this.art.stamps.map(s => s.s)).size;
    const stars = (n >= 6 ? 1 : 0) + (kinds >= 4 ? 1 : 0) + (this.art.border !== 'none' ? 1 : 0);
    Voice.say('Wah! Kamaal!', { pitch: 1.2, speed: 1.1, flavour: 'bubbly' });
    this.finish({ stars: Math.max(1, stars), title: '🎨 Beautiful truck art!', quest: 'truckart', again: false,
      lines: ['Sana: “Wah! Kamaal! (Amazing!) This goes on the back of a rickshaw.”', 'Look out for it when you ride a 🛺 in Lahore!'] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, P = this.panel;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#FFF1DC'); g.addColorStop(1, '#F2D6A8'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    drawPanel(ctx, this.art, P.x, P.y, P.w, P.h, t);
    if (this.ptr && this.ptr.x > P.x && this.ptr.x < P.x + P.w && this.ptr.y > P.y && this.ptr.y < P.y + P.h) {
      ctx.globalAlpha = 0.45; ctx.font = `${Math.round(P.h * 0.16 * this.size)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(this.pick, this.ptr.x, this.ptr.y); ctx.globalAlpha = 1;
    }
    text(ctx, `${this.art.stamps.length} stamps`, w / 2, P.y + P.h + 24, { size: 18 });
  }
}

// draw a truck-art panel (also used small on the rickshaws in town)
export function drawPanel(ctx, art, x, y, w, h, t = 0) {
  ctx.save(); ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.5, w / 160);
  ctx.fillStyle = art.bg; rr(ctx, x, y, w, h, h * 0.12); ctx.fill(); ctx.stroke();
  ctx.save(); rr(ctx, x, y, w, h, h * 0.12); ctx.clip();
  // the classic rays from the middle
  ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(x + w / 2, y + h / 2); ctx.arc(x + w / 2, y + h / 2, w, a, a + 0.18); ctx.closePath(); ctx.fill(); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#000';
  for (const s of art.stamps) { ctx.font = `${Math.round(h * 0.16 * s.z)}px sans-serif`; ctx.fillText(s.s, x + s.x * w, y + s.y * h); }
  ctx.restore();
  const b = art.border, n = Math.max(8, Math.round(w / 26));
  if (b === 'chain') { ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = Math.max(1.5, h / 60); for (let i = 0; i < n; i++) { const cx = x + (i + 0.5) * w / n; ctx.beginPath(); ctx.ellipse(cx, y + h + h * 0.05, w / n * 0.45, h * 0.035, 0, 0, Math.PI * 2); ctx.stroke(); } }
  if (b === 'bells') for (let i = 0; i < n; i++) { const cx = x + (i + 0.5) * w / n, sw = Math.sin(t * 4 + i) * 2; ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.moveTo(cx + sw, y + h); ctx.lineTo(cx - h * 0.04 + sw, y + h + h * 0.09); ctx.lineTo(cx + h * 0.04 + sw, y + h + h * 0.09); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (b === 'dots') for (let i = 0; i < n * 2; i++) { ctx.fillStyle = ['#fff', '#FFD84D', '#5BC0FF', '#FF8FB1'][i % 4]; ctx.beginPath(); ctx.arc(x + (i + 0.5) * w / (n * 2), y + h * 0.06, h * 0.022, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
