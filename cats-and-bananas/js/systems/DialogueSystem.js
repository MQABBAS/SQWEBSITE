import { Input } from '../core/Input.js';
import { Audio } from '../core/Audio.js';
import { el } from '../ui/UIManager.js';

// Speech boxes with a typewriter effect. Tap (or Enter/Space) to continue.
export const Dialogue = {
  active: false,

  say(lines, speakers = {}) {
    return new Promise(resolve => {
      const root = document.getElementById('dialogue');
      this.active = true;
      Input.releaseAll();
      root.innerHTML = '';
      root.classList.add('open');
      const box = el(`<div class="dialogue-box"><div class="who"><span class="face"></span><span class="name"></span></div><p class="text"></p><div class="next">▶</div></div>`);
      root.appendChild(box);
      const textEl = box.querySelector('.text');
      let i = 0, full = '', shown = 0, timer = null;

      const render = () => {
        const L = lines[i];
        const sp = speakers[L.who] || { name: L.who, face: '💬' };
        box.querySelector('.face').textContent = sp.face;
        box.querySelector('.name').textContent = sp.name;
        full = L.text; shown = 0;
        box.classList.remove('done');
        clearInterval(timer);
        Audio.sfx('talk');
        timer = setInterval(() => {
          shown += 2;
          textEl.textContent = full.slice(0, shown);
          if (shown % 8 === 0) Audio.sfx('talk');
          if (shown >= full.length) { clearInterval(timer); timer = null; box.classList.add('done'); }
        }, 26);
      };

      const finish = () => {
        clearInterval(timer); timer = null;
        this._finish = null;
        root.classList.remove('open');
        root.innerHTML = '';
        removeEventListener('keydown', key);
        this.active = false;
        Input.releaseAll();
        resolve();
      };

      const advance = e => {
        e?.preventDefault?.();
        if (timer) {
          clearInterval(timer); timer = null;
          textEl.textContent = full; box.classList.add('done');
          return;
        }
        i++;
        if (i >= lines.length) finish(); else render();
      };

      const key = e => { if (e.key === 'Enter' || e.key === ' ') advance(e); };
      this._finish = finish;
      box.addEventListener('pointerdown', advance);
      addEventListener('keydown', key);
      render();
    });
  },

  // close any open speech box (e.g. when leaving a level mid-conversation)
  cancel() { this._finish?.(); },
};
