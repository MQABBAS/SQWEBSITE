import { Save } from '../core/Save.js';
import { Input } from '../core/Input.js';
import { Audio } from '../core/Audio.js';
import { Voice } from '../core/Voice.js';
import { AgeMode } from '../hub/AgeMode.js';
import { el, esc } from '../ui/UIManager.js';

// Speech boxes with a typewriter effect. Tap (or Enter/Space) to continue.
// Dialogue 2: a speaker can have a babble voice, a line can offer choices, and talk() walks a
// little graph of lines: { start, nodes: { id: { who, text, next | choices:[{text, next, set}] | end } } }.
export const Dialogue = {
  active: false,
  closedAt: 0,
  // a scene can set anchor = who => {x, y} (screen px) or null. Then the words show as a speech
  // bubble over that person instead of the bar along the bottom (smaller, and you still see the street)
  anchor: null,
  get justClosed() { return performance.now() - this.closedAt < 450; },

  // show one line; resolves with the chosen choice index (or -1)
  _line(box, L, speakers) {
    return new Promise(resolve => {
      const textEl = box.querySelector('.text'), chEl = box.querySelector('.choices');
      const sp = speakers[L.who] || { name: L.who, face: '💬' };
      box.querySelector('.face').textContent = sp.face || '💬';
      box.querySelector('.name').textContent = sp.name || '';
      box.querySelector('.who').style.display = sp.name || sp.face ? '' : 'none';
      this._who = L.who; this._place();
      const full = L.text; let shown = 0, timer = null;
      box.classList.remove('done', 'asking');
      chEl.innerHTML = '';
      // voices: little ones hear the words read aloud, everyone else hears the babble
      const little = (AgeMode.id === 'little' || Save.data?.settings?.readAloud) && sp.read !== false;
      if (little && Voice.read(full)) { /* read aloud */ }
      else if (sp.voice) Voice.say(full, sp.voice);
      else Audio.sfx('talk');
      const finishTyping = () => {
        clearInterval(timer); timer = null;
        textEl.textContent = full; box.classList.add('done');
        if (L.choices?.length) {
          box.classList.add('asking');
          chEl.innerHTML = L.choices.map((c, i) => `<button class="btn small dlg-choice" data-i="${i}">${esc(c.text)}</button>`).join('');
        }
      };
      timer = setInterval(() => {
        shown += 2;
        textEl.textContent = full.slice(0, shown);
        if (!sp.voice && shown % 8 === 0) Audio.sfx('talk');
        if (shown >= full.length) finishTyping();
      }, 26);
      const done = i => { cleanup(); resolve(i); };
      const advance = e => {
        if (e?.target?.closest?.('.dlg-choice')) return;
        e?.preventDefault?.();
        if (timer) { finishTyping(); return; }
        if (L.choices?.length) return;          // must pick one
        done(-1);
      };
      const pick = e => { const b = e.target.closest('.dlg-choice'); if (!b) return; e.preventDefault(); e.stopPropagation(); Audio.sfx('boop'); done(+b.dataset.i); };
      const key = e => {
        if (L.choices?.length && box.classList.contains('asking') && /^[1-9]$/.test(e.key) && L.choices[+e.key - 1]) { done(+e.key - 1); return; }
        if (e.key === 'Enter' || e.key === ' ') advance(e);
      };
      const cleanup = () => { clearInterval(timer); box.removeEventListener('pointerdown', advance); chEl.removeEventListener('pointerdown', pick); removeEventListener('keydown', key); this._cancel = null; };
      this._cancel = () => { cleanup(); resolve(-2); };
      box.addEventListener('pointerdown', advance);
      chEl.addEventListener('pointerdown', pick);
      addEventListener('keydown', key);
    });
  },

  _open() {
    const root = document.getElementById('dialogue');
    this.active = true;
    Input.releaseAll();
    root.innerHTML = '';
    root.classList.add('open');
    this._who = null;
    const tick = () => { if (!this.active) return; this._place(); this._raf = requestAnimationFrame(tick); };
    this._raf = requestAnimationFrame(tick);
    const box = el(`<div class="dialogue-box"><div class="who"><span class="face"></span><span class="name"></span></div><p class="text"></p><div class="choices"></div><div class="next">▶</div></div>`);
    root.appendChild(box);
    return box;
  },
  // follow the speaker with a bubble when the scene gave an anchor; otherwise the bottom bar
  _place() {
    const root = document.getElementById('dialogue'); if (!root) return;
    let a = null;
    try { a = this.anchor && this._who ? this.anchor(this._who) : null; } catch { a = null; }
    const big = root.querySelector('.choices button');   // questions with answers stay big and easy to tap
    if (!a || big) { if (root.classList.contains('bubble')) { root.classList.remove('bubble', 'below'); root.style.left = root.style.top = ''; } return; }
    const W = innerWidth, H = innerHeight, bw = Math.min(380, W * 0.7);
    const x = Math.max(bw / 2 + 8, Math.min(W - bw / 2 - 8, a.x));
    const below = a.y < 170;
    root.classList.add('bubble'); root.classList.toggle('below', below);
    root.style.left = x + 'px'; root.style.top = Math.max(8, Math.min(H - 8, below ? a.y + 40 : a.y)) + 'px';
    root.style.setProperty('--tail', `${Math.max(16, Math.min(bw - 16, a.x - (x - bw / 2)))}px`);
  },
  _close() {
    const root = document.getElementById('dialogue');
    cancelAnimationFrame(this._raf); this.closedAt = performance.now();
    root.classList.remove('open', 'bubble', 'below'); root.style.left = root.style.top = ''; root.innerHTML = '';
    this.active = false; this._finish = null;
    Voice.stop();
    Input.releaseAll();
  },

  // a list of lines: [{ who, text, choices? }]. Resolves with the choices made (index per line).
  async say(lines, speakers = {}) {
    const box = this._open();
    let stop = false; this._finish = () => { stop = true; this._cancel?.(); };
    const picks = [];
    for (const L of lines) { if (stop) break; const i = await this._line(box, L, speakers); if (i === -2) break; picks.push(i); }
    this._close();
    return picks;
  },

  // walk a talk graph. vars = { name } fills {name}. onSet(key, value) gets each choice's flags,
  // onStart(questId) when a line starts a quest. Resolves with the list of node ids visited.
  async talk(script, { who, speakers = {}, vars = {}, onSet, onStart } = {}) {
    const box = this._open();
    let stop = false; this._finish = () => { stop = true; this._cancel?.(); };
    const fill = s => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
    let id = script.start || 'a'; const seen = [];
    for (let guard = 0; id && guard < 40 && !stop; guard++) {
      const n = script.nodes[id]; if (!n) break;
      seen.push(id);
      if (n.set) for (const [k, v] of Object.entries(n.set)) onSet?.(k, v);
      if (n.start) onStart?.(n.start);
      const L = { who: n.who || who, text: fill(n.text), choices: n.choices?.map(c => ({ ...c, text: fill(c.text) })) };
      const i = await this._line(box, L, speakers);
      if (i === -2) break;
      const c = n.choices?.[i];
      if (c) { if (c.set) for (const [k, v] of Object.entries(c.set)) onSet?.(k, v); if (c.start) onStart?.(c.start); if (c.end) break; id = c.next; }
      else if (n.end) break;
      else id = n.next;
    }
    this._close();
    return seen;
  },

  // close any open speech box (e.g. when leaving a level mid-conversation)
  cancel() { this._finish?.(); },
};
