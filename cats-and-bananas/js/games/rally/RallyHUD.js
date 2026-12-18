// 🏁 The rally screen buttons: big GAS and BRAKE pedals (multi-touch), fuel, distance and coins.
import { Save } from '../../core/Save.js';
import { Platform } from '../../platform/Platform.js';
import { el, esc } from '../../ui/UIManager.js';
import { Audio } from '../../core/Audio.js';

export class RallyHUD {
  constructor({ boost = false, best = 0, onPause, onEnd }) {
    this.input = { gas: false, brake: false, boost: false };
    this.node = el(`<div class="rally-hud ${Save.data.settings.bigButtons ? 'big' : ''}">
      <div class="r-top">
        <div class="r-fuel" aria-label="Banana Juice"><span>🧃</span><div class="bar"><i></i></div></div>
        <div class="r-dist"><b>0 m</b><small>${best ? `Best ${best} m` : 'Go go go!'}</small></div>
        <div class="r-coins">🪙 <b>0</b></div>
        <button class="r-horn" aria-label="Horn">📯</button>
        <button class="r-pause" aria-label="Pause">⏸</button>
      </div>
      <button class="r-goals" aria-label="Challenges"></button>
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
    this.gasBtn = this.node.querySelector('.pedal.gas');
    this.node.querySelector('.r-pause').onclick = () => onPause?.();
    // 📯 beep beep!
    this.node.querySelector('.r-horn').onclick = () => { Audio.sfx('beep'); this.say('📯 BEEP BEEP!'); };
    // 🎯 the three goals: open at the start, then shrinks to a little chip (tap to open again)
    this.goalsEl = this.node.querySelector('.r-goals');
    this.goalsOpen = true;
    this._gt = setTimeout(() => { this.goalsOpen = false; this.drawGoals(); }, 6000);
    this.goalsEl.onclick = () => { this.goalsOpen = !this.goalsOpen; clearTimeout(this._gt); this.drawGoals(); };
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

  goals(list, lvl, done) {
    this._goals = { list, lvl, done };
    this.drawGoals();
  }
  drawGoals() {
    const g = this._goals; if (!g) return;
    const n = g.list.filter(x => x.p >= 1).length;
    const html = g.done ? '🎯 All challenges done! 🏆' : this.goalsOpen
      ? `<b>🎯 Level ${g.lvl} goals</b>${g.list.map(x => `<span class="gl"><i style="width:${Math.round(x.p * 100)}%"></i><em>${esc(x.text)}</em></span>`).join('')}`
      : `🎯 ${g.list.map(x => (x.p >= 1 ? '✅' : x.p > 0 ? '◐' : '○')).join('')}`;
    if (html !== this._gh) { this._gh = html; this.goalsEl.innerHTML = html; this.goalsEl.classList.toggle('open', this.goalsOpen && !g.done); }
    return n;
  }

  set({ fuel, m, coins, stuck, hold = 0 }) {
    // the gas button fills up like a timer while you hold it (red when the nose is about to lift)
    const hq = Math.round(hold * 40) / 40;
    if (hq !== this._hold) { this._hold = hq; this.gasBtn.style.setProperty('--hold', hq); this.gasBtn.classList.toggle('hot', hq >= 0.8); }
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
  destroy() { clearTimeout(this._gt); removeEventListener('blur', this.release); this.node.remove(); }
}
