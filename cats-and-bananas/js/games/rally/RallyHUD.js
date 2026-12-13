// 🏁 The rally screen buttons: big GAS and BRAKE pedals (multi-touch), fuel, distance and coins.
import { Save } from '../../core/Save.js';
import { Platform } from '../../platform/Platform.js';
import { el } from '../../ui/UIManager.js';

export class RallyHUD {
  constructor({ boost = false, best = 0, onPause, onEnd }) {
    this.input = { gas: false, brake: false, boost: false };
    this.node = el(`<div class="rally-hud ${Save.data.settings.bigButtons ? 'big' : ''}">
      <div class="r-top">
        <div class="r-fuel" aria-label="Banana Juice"><span>🧃</span><div class="bar"><i></i></div></div>
        <div class="r-dist"><b>0 m</b><small>${best ? `Best ${best} m` : 'Go go go!'}</small></div>
        <div class="r-coins">🪙 <b>0</b></div>
        <button class="r-pause" aria-label="Pause">⏸</button>
      </div>
      <div class="r-msg"></div>
      <button class="r-end hidden">🏳️ Stuck? End run</button>
      <button class="pedal brake" data-p="brake" aria-label="Brake and reverse"><span>◀</span><small>BRAKE</small></button>
      <button class="pedal gas" data-p="gas" aria-label="Gas"><span>▶</span><small>GAS</small></button>
      <button class="pedal boost ${boost ? '' : 'hidden'}" data-p="boost" aria-label="Boost"><span>🔥</span><small>BOOST</small></button>
    </div>`);
    document.getElementById('screens').appendChild(this.node);
    this.fuelBar = this.node.querySelector('.r-fuel i');
    this.distEl = this.node.querySelector('.r-dist b');
    this.coinEl = this.node.querySelector('.r-coins b');
    this.msgEl = this.node.querySelector('.r-msg');
    this.endBtn = this.node.querySelector('.r-end');
    this.node.querySelector('.r-pause').onclick = () => onPause?.();
    this.endBtn.onclick = () => onEnd?.();
    // pedals: each finger is tracked, so you can press GAS and BOOST together
    const held = new Map();
    const refresh = () => {
      const on = new Set(held.values());
      for (const k of ['gas', 'brake', 'boost']) {
        this.input[k] = on.has(k);
        this.node.querySelector(`[data-p=${k}]`).classList.toggle('down', on.has(k));
      }
    };
    for (const b of this.node.querySelectorAll('.pedal')) {
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); b.setPointerCapture?.(e.pointerId); held.set(e.pointerId, b.dataset.p); refresh();
        if (Save.data.settings.vibration) Platform.haptic('light');
      });
      const up = e => { held.delete(e.pointerId); refresh(); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
      b.addEventListener('contextmenu', e => e.preventDefault());
    }
    this.release = () => { held.clear(); refresh(); };
    addEventListener('blur', this.release);
    requestAnimationFrame(() => this.node.classList.add('in'));
  }

  set({ fuel, m, coins, stuck }) {
    this.fuelBar.style.width = `${Math.max(0, Math.min(1, fuel)) * 100}%`;
    this.fuelBar.parentElement.parentElement.classList.toggle('low', fuel < 0.25);
    if (this._m !== m) { this._m = m; this.distEl.textContent = `${m} m`; }
    if (this._c !== coins) { this._c = coins; this.coinEl.textContent = coins; }
    this.endBtn.classList.toggle('hidden', !stuck);
  }

  say(text, kind = '') {
    this.msgEl.textContent = text;
    this.msgEl.className = `r-msg show ${kind}`;
    clearTimeout(this._mt);
    this._mt = setTimeout(() => { this.msgEl.className = 'r-msg'; }, 1500);
  }

  show(v) { this.node.classList.toggle('hidden', !v); if (!v) this.release(); }
  destroy() { removeEventListener('blur', this.release); this.node.remove(); }
}
