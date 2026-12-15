// 🎮 Party controls: up to 4 players on one screen. Each player owns a corner with 1 or 2
// buttons in their colour (multi-touch, every finger tracked). Keyboard on the web:
// P1 A/D, P2 ←/→, P3 J/L, P4 4/6. Bots set their buttons with setBot().
import { Save } from '../../core/Save.js';
import { Platform } from '../../platform/Platform.js';
import { el } from '../../ui/UIManager.js';

export const SEAT_COLORS = ['#E94B4B', '#3E8EF7', '#3DBB5C', '#F5B52E'];
export const SEAT_NAMES = ['Red', 'Blue', 'Green', 'Yellow'];
export const SEAT_DOTS = ['🔴', '🔵', '🟢', '🟡'];
export const KEYS = [['a', 'd'], ['ArrowLeft', 'ArrowRight'], ['j', 'l'], ['4', '6']];
export const KEY_LABELS = [['A', 'D'], ['←', '→'], ['J', 'L'], ['4', '6']];
const CORNERS = ['bl', 'br', 'tl', 'tr'];

export class PartyInput {
  // seats: [{ kind: 'player' | 'bot' }], buttons: 1 or 2, labels: e.g. ['◀', '▶'] or ['HOLD']
  constructor(seats, buttons = 2, labels = ['◀', '▶']) {
    this.n = seats.length;
    this.buttons = buttons;
    this.held = seats.map(() => [false, false]);
    this.downLatch = seats.map(() => [false, false]);
    this.upLatch = seats.map(() => [false, false]);
    this.bots = seats.map(s => s.kind === 'bot');
    this.seatOf = seats.map((s, p) => s.seat ?? p); // which corner, colour and keys each player uses
    const big = Save.data.settings.bigButtons;
    this.node = el(`<div class="party-pad ${big ? 'big' : ''} b${buttons}"></div>`);
    seats.forEach((s, p) => {
      if (s.kind !== 'player') return;
      const q = this.seatOf[p];
      const g = el(`<div class="pp-corner ${CORNERS[q]}" style="--pc:${SEAT_COLORS[q]}"></div>`);
      for (let b = 0; b < buttons; b++) {
        const btn = el(`<button class="pp-btn" data-p="${p}" data-b="${b}" aria-label="${SEAT_NAMES[q]} ${labels[b]}">${labels[b]}</button>`);
        g.appendChild(btn);
      }
      this.node.appendChild(g);
    });
    const fingers = new Map(); // pointerId -> [p, b]
    const set = (p, b, v) => {
      if (this.held[p][b] === v) return;
      this.held[p][b] = v;
      (v ? this.downLatch : this.upLatch)[p][b] = true;
      this.node.querySelector(`[data-p="${p}"][data-b="${b}"]`)?.classList.toggle('down', v);
    };
    this.set = set;
    for (const btn of this.node.querySelectorAll('.pp-btn')) {
      btn.addEventListener('pointerdown', e => {
        e.preventDefault();
        try { btn.setPointerCapture?.(e.pointerId); } catch { /* fine: the press still counts */ }
        const pb = [+btn.dataset.p, +btn.dataset.b];
        fingers.set(e.pointerId, pb); set(pb[0], pb[1], true);
        if (Save.data.settings.vibration) Platform.haptic('light');
      });
      const up = e => {
        const pb = fingers.get(e.pointerId);
        if (!pb) return;
        fingers.delete(e.pointerId);
        if (![...fingers.values()].some(q => q[0] === pb[0] && q[1] === pb[1])) set(pb[0], pb[1], false);
      };
      btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('lostpointercapture', up);
      btn.addEventListener('contextmenu', e => e.preventDefault());
    }
    // keyboard: in a one-button game either key of the pair is the button
    const find = key => {
      for (let p = 0; p < this.n; p++) {
        if (this.bots[p]) continue;
        const i = KEYS[this.seatOf[p]].findIndex(k => k.toLowerCase() === key.toLowerCase());
        if (i >= 0) return [p, buttons === 1 ? 0 : i];
      }
      return null;
    };
    this.onDown = e => { const pb = find(e.key); if (pb && !e.repeat) { set(pb[0], pb[1], true); e.preventDefault(); } };
    this.onUp = e => { const pb = find(e.key); if (pb) set(pb[0], pb[1], false); };
    this.onBlur = () => { for (let p = 0; p < this.n; p++) if (!this.bots[p]) for (let b = 0; b < 2; b++) set(p, b, false); fingers.clear(); };
    addEventListener('keydown', this.onDown); addEventListener('keyup', this.onUp); addEventListener('blur', this.onBlur);
    document.getElementById('screens').appendChild(this.node);
    requestAnimationFrame(() => this.node.classList.add('in'));
  }

  setBot(p, b, v) { if (this.bots[p]) this.set(p, b, !!v); }
  pressed(p, b = 0) { return this.downLatch[p][b]; }
  released(p, b = 0) { return this.upLatch[p][b]; }
  endFrame() { for (let p = 0; p < this.n; p++) for (let b = 0; b < 2; b++) { this.downLatch[p][b] = false; this.upLatch[p][b] = false; } }
  show(v) { this.node.classList.toggle('hidden', !v); if (!v) this.onBlur(); }
  destroy() {
    removeEventListener('keydown', this.onDown); removeEventListener('keyup', this.onUp); removeEventListener('blur', this.onBlur);
    this.node.remove();
  }
}
