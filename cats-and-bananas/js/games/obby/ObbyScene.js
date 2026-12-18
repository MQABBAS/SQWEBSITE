// 🏃 Obby Maker: build your own obstacle course out of blocks, beat it yourself, then swap it
// with friends as a code (nothing goes online). Or race the 6 starter courses for ⭐.
import { ALL_OPEN } from '../../core/Open.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, cloud, banana } from '../../core/Renderer.js';
import { drawCharacter } from '../../entities/Character.js';
import { UI, el, esc, confirmPanel } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Platform } from '../../platform/Platform.js';
import { AgeMode } from '../../hub/AgeMode.js';
import * as O from './Obby.js';
import { resultsOffers } from '../../ui/AdOffers.js';

const FAST = typeof location !== 'undefined' && /[?&]fast\b/.test(location.search);
const T = O.T;
const fixed = new WeakSet();
// the save, repaired once (so references to courses stay the same while you play)
export function obbySave() {
  const g = Save.data.games;
  if (!g.obby || !fixed.has(g.obby)) { g.obby = O.fixObby(g.obby); fixed.add(g.obby); }
  return g.obby;
}

export class ObbyScene {
  constructor(game, data = {}) {
    this.game = game; this.data = data; this.t = 0; this.state = 'menu'; this.fx = []; this.camX = 0;
    this.input = { dir: 0, jump: false }; this.keys = {}; this.tool = 'G'; this.undo = [];
  }
  get v() { return obbySave(); }

  enter() {
    UI.hud(false); UI.clear();
    Audio.music('obby');
    const c = this.game.canvas;
    this.onDown = e => { if (this.state === 'edit' && !this.blocked()) { this.painting = true; this.lastCell = null; this.panFrom = null; c.setPointerCapture?.(e.pointerId); this.paintAt(e, true); } };
    this.onMove = e => { if (this.state === 'edit' && this.painting) this.paintAt(e, false); };
    this.onUp = () => { this.painting = false; this.panFrom = null; };
    c.addEventListener('pointerdown', this.onDown); c.addEventListener('pointermove', this.onMove);
    c.addEventListener('pointerup', this.onUp); c.addEventListener('pointercancel', this.onUp);
    this.onWheel = e => { if (this.state === 'edit') { this.scroll((e.deltaX || e.deltaY) * 0.8); e.preventDefault(); } };
    c.addEventListener('wheel', this.onWheel, { passive: false });
    this.onKey = e => {
      if (e.target?.tagName === 'INPUT' || e.target?.tagName === 'TEXTAREA') return;
      const down = e.type === 'keydown';
      if (['ArrowLeft', 'a', 'A'].includes(e.key)) this.keys.l = down;
      if (['ArrowRight', 'd', 'D'].includes(e.key)) this.keys.r = down;
      if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) { this.keys.j = down; if (this.state === 'play') e.preventDefault(); }
      if (down && e.key === 'Escape' && this.state === 'play') this.pause();
      if (this.state === 'edit' && down && e.key === 'ArrowLeft') this.scroll(-T * 2);
      if (this.state === 'edit' && down && e.key === 'ArrowRight') this.scroll(T * 2);
    };
    addEventListener('keydown', this.onKey); addEventListener('keyup', this.onKey);
    this.menu();
  }
  exit() {
    this.exited = true;
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); c.removeEventListener('pointermove', this.onMove);
    c.removeEventListener('pointerup', this.onUp); c.removeEventListener('pointercancel', this.onUp); c.removeEventListener('wheel', this.onWheel);
    removeEventListener('keydown', this.onKey); removeEventListener('keyup', this.onKey);
    clearTimeout(this.tipT); this.hudNode?.remove(); UI.clear();
  }
  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 2 }); }
  blocked() { return !!document.querySelector('#screens .overlay:not(.closing)'); }
  panel(html, cls = '') { const node = el(`<div class="screen overlay"><div class="panel ${cls}">${html}</div></div>`); UI.overlay(node); return node; }
  setHud(html, cls) {
    this.hudNode?.remove();
    this.hudNode = el(`<div class="gd-hud ob-hud ${cls}">${html}</div>`);
    document.getElementById('screens').appendChild(this.hudNode);
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
    return this.hudNode;
  }

  // ================= 📋 the menu =================
  menu() {
    this.state = 'menu'; this.run = null; this.hudNode?.remove(); this.hudNode = null; UI.clear();
    const v = this.v;
    const starters = O.STARTERS.map((S, i) => {
      const open = ALL_OPEN || i === 0 || (v.stars[O.STARTERS[i - 1].id] || 0) > 0, st = v.stars[S.id] || 0;
      return `<button class="ob-card ${open ? '' : 'locked'}" data-s="${S.id}" style="--th:${O.themeById(S.c.theme).sky[0]}">
        <span class="ob-ic">${open ? O.themeById(S.c.theme).icon : '🔒'}</span><b>${i + 1}. ${esc(S.c.name)}</b>
        <small>${open ? '⭐'.repeat(st) + '☆'.repeat(3 - st) : 'Finish the last one'}</small>${v.best[S.id] ? `<em>⏱ ${v.best[S.id].toFixed(1)} s</em>` : ''}</button>`;
    }).join('');
    const mine = v.mine.map((m, i) => `<div class="ob-mine" data-i="${i}" style="--th:${O.themeById(m.theme).sky[0]}">
        <b>${O.themeById(m.theme).icon} ${esc(m.name)}</b><small>${m.ok ? '✅ Beaten: ready to share' : '🚧 Beat it to share it'}</small>
        <span><button class="btn small green" data-a="play" data-i="${i}">▶</button><button class="btn small" data-a="edit" data-i="${i}">✏️</button>${m.ok ? `<button class="btn small" data-a="share" data-i="${i}">📤</button>` : ''}<button class="btn small ghost" data-a="del" data-i="${i}">🗑</button></span></div>`).join('');
    const played = v.played.map((m, i) => `<button class="ob-chip" data-a="fplay" data-i="${i}">${O.themeById(m.theme).icon} ${esc(m.name)}</button>`).join('');
    const node = this.panel(`<button class="close-x" aria-label="Back">✕</button>
      <h2>🏃 Obby Maker</h2>
      <p class="center muted">Build an obstacle course, beat it, then share its code with a friend! ⭐ ${O.obbyStars(v)}/24</p>
      <h3>🏁 Starter courses</h3><div class="ob-cards">${starters}</div>
      <h3>🛠️ My obbies <small>(${v.mine.length}/${O.MAX_MINE})</small></h3>
      <div class="ob-mines">${mine}${v.mine.length < O.MAX_MINE ? '<button class="ob-new" data-a="new">➕ Make a new obby</button>' : ''}</div>
      <h3>📥 A friend's obby</h3>
      <div class="ob-code"><input class="ob-in" placeholder="Paste a code like OBBY-…" maxlength="2000" autocomplete="off" spellcheck="false"><button class="btn small green" data-a="code">▶ Play</button></div>
      ${played ? `<div class="ob-played">${played}</div>` : ''}`, 'has-close ob-menu');
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('close-x')) { UI.close(node); return this.back(); }
      const a = b.dataset.a, i = +b.dataset.i;
      if (b.dataset.s) {
        const k = O.STARTERS.findIndex(S => S.id === b.dataset.s);
        if (b.classList.contains('locked')) { Audio.sfx('oops'); return toast(`🔒 Finish ${O.STARTERS[k - 1].c.name} first!`); }
        UI.close(node); return this.play({ kind: 'starter', id: b.dataset.s });
      }
      if (a === 'new') { UI.close(node); return this.edit(-1); }
      if (a === 'play') { UI.close(node); return this.play({ kind: 'mine', i }); }
      if (a === 'edit') { UI.close(node); return this.edit(i); }
      if (a === 'share') return this.share(v.mine[i]);
      if (a === 'fplay') { UI.close(node); return this.play({ kind: 'friend', i }); }
      if (a === 'del') return confirmPanel(`Delete "${v.mine[i].name}"?`, () => { v.mine.splice(i, 1); Save.write(); Audio.sfx('crunch'); this.menu(); }, { yes: '🗑 Delete', no: 'Keep it' });
      if (a === 'code') {
        const c = O.decode(node.querySelector('.ob-in').value);
        if (!c) { Audio.sfx('oops'); return toast('🤔 That code doesn\'t work. Check every letter!'); }
        const sameAt = v.played.findIndex(m => O.encode(m) === O.encode(c));
        if (sameAt >= 0) v.played.splice(sameAt, 1);
        v.played.unshift({ ...c, id: 'f' + Date.now().toString(36), ok: true, best: 0 }); v.played.length = Math.min(v.played.length, O.MAX_MINE);
        Save.write(); Audio.sfx('magic'); UI.close(node);
        return this.play({ kind: 'friend', i: 0 });
      }
    });
  }
  share(m) {
    const code = O.encode(m);
    Audio.sfx('twinkle');
    const node = this.panel(`<h2>📤 Share "${esc(m.name)}"</h2>
      <p class="center">Send this code to a friend. They tap <b>📥 A friend's obby</b> and paste it in.</p>
      <textarea class="ob-share" readonly rows="3">${esc(code)}</textarea>
      <div class="row"><button class="btn green" data-a="copy">📋 Copy code</button><button class="btn ghost" data-a="ok">Done</button></div>`, 'center ob-sharep');
    node.addEventListener('click', async e => {
      const a = e.target.closest('button')?.dataset.a; if (!a) return;
      if (a === 'ok') return UI.close(node);
      const ta = node.querySelector('.ob-share'); ta.select();
      try { await navigator.clipboard.writeText(code); toast('📋 Copied!', 'good'); } catch { try { document.execCommand('copy'); toast('📋 Copied!', 'good'); } catch { toast('Select the code and copy it.'); } }
    });
  }

  // ================= ✏️ the editor =================
  edit(i) {
    const v = this.v;
    this.slot = i;
    this.course = i >= 0 && v.mine[i] ? O.copyCourse(v.mine[i]) : O.blank(O.START_W, `My Obby ${v.made + 1}`, O.THEMES[v.made % O.THEMES.length].id);
    this.undo = []; this.dirty = i < 0; this.camX = 0;
    this.editHud();
    this.tip(AgeMode.id === 'little' ? '👆 Pick a block, then tap to place it!' : '👆 Pick a block and drag to build. ▶ Test when you\'re done!', 4);
  }
  editHud() {
    this.state = 'edit'; this.run = null; UI.clear();
    const c = this.course;
    const pal = O.BLOCKS.map(b => `<button class="ob-blk ${this.tool === b.ch ? 'on' : ''}" data-t="${esc(b.ch)}" title="${esc(b.name)}">${b.icon}<small>${esc(b.name)}</small></button>`).join('');
    const h = this.setHud(`
      <div class="gd-top">
        <button class="gd-b round" data-a="menu" aria-label="Back">✕</button>
        <button class="gd-b ob-name" data-a="name">✏️ <b>${esc(c.name)}</b></button>
        <button class="gd-b round" data-a="theme" aria-label="Theme">${O.themeById(c.theme).icon}</button>
        <button class="gd-b round" data-a="undo" aria-label="Undo">↩</button>
        <button class="gd-b round" data-a="clear" aria-label="Clear">🗑</button>
        <button class="gd-b" data-a="wider" aria-label="Longer">↔ ${c.w}</button>
        <span class="grow"></span>
        <button class="gd-b" data-a="save">💾 Save</button>
        <button class="gd-b ob-go" data-a="test">▶ Test</button>
      </div>
      <div class="gd-hint ob-tip" hidden></div>
      <button class="ob-scroll l" data-a="left" aria-label="Scroll left">◀</button><button class="ob-scroll r" data-a="right" aria-label="Scroll right">▶</button>
      <div class="ob-pal"><button class="ob-blk ${this.tool === '.' ? 'on' : ''}" data-t="." title="Eraser">🧽<small>Eraser</small></button><button class="ob-blk ${this.tool === 'pan' ? 'on' : ''}" data-t="pan" title="Move">✋<small>Move</small></button>${pal}</div>`, 'ob-edit');
    this.$ = { tip: h.querySelector('.ob-tip') };
    h.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t) { this.tool = b.dataset.t; Audio.sfx('tap'); h.querySelectorAll('.ob-blk').forEach(x => x.classList.toggle('on', x === b)); const bl = O.blockByCh(this.tool); if (bl?.tip) this.tip(`${bl.icon} ${bl.name}: ${bl.tip}`, 2.5); return; }
      switch (b.dataset.a) {
        case 'menu': return this.leaveEditor();
        case 'name': return this.rename();
        case 'theme': { const k = O.THEMES.findIndex(t => t.id === c.theme); c.theme = O.THEMES[(k + 1) % O.THEMES.length].id; b.textContent = O.themeById(c.theme).icon; this.dirty = true; Audio.sfx('pop'); return; }
        case 'undo': { const u = this.undo.pop(); if (u) { this.course.rows = u.rows; this.course.w = u.w; this.dirty = true; Audio.sfx('boop'); this.editHud(); } return; }
        case 'clear': return confirmPanel('Clear the whole course?', () => { this.snap(); const n = O.blank(c.w, c.name, c.theme); c.rows = n.rows; this.dirty = true; Audio.sfx('crunch'); }, { yes: '🗑 Clear', no: 'Keep it' });
        case 'wider': { this.snap(); O.resize(c, c.w >= O.MAX_W ? O.START_W : c.w + 20); if (!O.find(c, 'F')) O.put(c, c.w - 3, O.ROWS - 2, 'F'); this.dirty = true; Audio.sfx('click'); b.textContent = `↔ ${c.w}`; this.scroll(0); return; }
        case 'left': return this.scroll(-T * 6);
        case 'right': return this.scroll(T * 6);
        case 'save': return this.saveCourse(true);
        case 'test': return this.test();
      }
    });
  }
  snap() { this.undo.push({ rows: [...this.course.rows], w: this.course.w }); if (this.undo.length > 40) this.undo.shift(); }
  view() {
    const H = this.game.view.h;
    if (this.state === 'edit') { const k = Math.min(1, (H - 140) / (O.ROWS * T)); return { k, oy: 62 }; }
    return { k: 1, oy: H - O.ROWS * T - 10 };
  }
  scroll(d) {
    const W = this.game.view.w, { k } = this.view();
    this.camX = Math.max(0, Math.min(Math.max(0, this.course.w * T - W / k), this.camX + d));
  }
  cellAt(e) {
    const p = this.game.toVirtual(e.clientX, e.clientY), { k, oy } = this.view();
    return { x: Math.floor((p.x / k + this.camX) / T), y: Math.floor((p.y - oy) / k / T), vx: p.x };
  }
  paintAt(e, first) {
    const cell = this.cellAt(e), c = this.course;
    if (this.tool === 'pan') {
      if (this.panFrom != null) this.scroll((this.panFrom - cell.vx) / this.view().k);
      this.panFrom = cell.vx; return;
    }
    if (cell.y < 0 || cell.y >= O.ROWS || cell.x < 0 || cell.x >= c.w) return;
    const k = cell.x + ',' + cell.y; if (k === this.lastCell) return; this.lastCell = k;
    if (O.get(c, cell.x, cell.y) === this.tool) return;
    if (first) this.snap();
    O.put(c, cell.x, cell.y, this.tool); this.dirty = true;
    Audio.sfx(this.tool === '.' ? 'boop' : 'tap');
    this.fx.push({ x: cell.x * T + T / 2, y: cell.y * T + T / 2, s: '✨', t: 0.6, size: 14 });
  }
  rename() {
    const c = this.course;
    const node = this.panel(`<h2>✏️ Name your obby</h2><input class="ob-namein" maxlength="${O.NAME_MAX}" value="${esc(c.name)}" autocomplete="off">
      <div class="row"><button class="btn green" data-a="ok">👍 OK</button></div>`, 'center');
    const inp = node.querySelector('input'); setTimeout(() => inp.focus(), 50);
    const done = () => { c.name = O.cleanName(inp.value); this.dirty = true; UI.close(node); this.editHud(); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(); });
    node.addEventListener('click', e => { if (e.target.closest('[data-a=ok]')) done(); });
  }
  // returns the saved course (keeps its "beaten" tick only if nothing changed)
  saveCourse(say) {
    const v = this.v, c = this.course;
    const pr = O.problems(c);
    if (pr.length) { Audio.sfx('oops'); this.tip(pr.includes('start') ? '🟢 Put a Start block somewhere!' : pr.includes('finish') ? '🏁 Put a Finish block somewhere!' : '🟢 The Start is stuck under a block!', 3); return null; }
    let m = v.mine[this.slot];
    if (!m) {
      if (v.mine.length >= O.MAX_MINE) { toast(`You can keep ${O.MAX_MINE} obbies. Delete one first!`); return null; }
      m = { id: 'o' + Date.now().toString(36), ok: false, best: 0 }; v.mine.push(m); this.slot = v.mine.length - 1; v.made++;
    }
    const changed = m.rows?.join() !== c.rows.join() || m.w !== c.w;
    Object.assign(m, O.copyCourse(c)); if (changed) { m.ok = false; m.best = 0; }
    Save.write(); this.dirty = false;
    if (say) { Audio.sfx('chime'); this.tip(m.ok ? '💾 Saved!' : '💾 Saved! Now ▶ Test it: beat it to share it.', 2.5); }
    return m;
  }
  test() {
    const m = this.saveCourse(false); if (!m) return;
    Audio.sfx('whoosh');
    this.play({ kind: 'test', i: this.slot });
  }
  leaveEditor() {
    if (!this.dirty) return this.menu();
    const node = this.panel(`<h2>💾 Save your obby?</h2><div class="row"><button class="btn green" data-a="save">💾 Save</button><button class="btn ghost" data-a="drop">Don't save</button><button class="btn ghost" data-a="stay">✏️ Keep building</button></div>`, 'center');
    node.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a; if (!a) return;
      UI.close(node);
      if (a === 'save' && this.saveCourse(false)) this.menu();
      if (a === 'drop') this.menu();
    });
  }

  // ================= ▶ playing =================
  play(what) {
    const v = this.v;
    this.what = what;
    const c = what.kind === 'starter' ? O.starterById(what.id).c : what.kind === 'friend' ? v.played[what.i] : v.mine[what.i];
    if (!c) return this.menu();
    this.course = what.kind === 'test' ? this.course : O.copyCourse(c);
    this.run = O.makeRun(this.course, AgeMode.id);
    this.state = 'play'; this.bot = null; this.acc = 0; this.fx = []; this.input = { dir: 0, jump: false }; this.keys = {}; this.camX = 0; this.touch = { l: false, r: false, j: false };
    UI.clear();
    const h = this.setHud(`
      <div class="gd-top">
        <button class="gd-b round" data-a="pause" aria-label="Pause">⏸</button>
        <span class="gd-pill ob-title">${O.themeById(this.course.theme).icon} ${esc(this.course.name)}</span>
        <span class="gd-pill">⏱ <b class="ob-time">0.0</b></span>
        ${this.run.bananas ? `<span class="gd-pill">🍌 <b class="ob-ban">0</b>/${this.run.bananas}</span>` : ''}
        <span class="gd-pill">🔄 <b class="ob-falls">0</b></span>
        ${what.kind === 'test' ? '<button class="gd-b" data-a="edit">✏️ Edit</button>' : ''}
      </div>
      <div class="gd-hint ob-tip" hidden></div>
      <div class="ob-pad l"><button class="ob-k" data-k="l" aria-label="Left">◀</button><button class="ob-k" data-k="r" aria-label="Right">▶</button></div>
      <div class="ob-pad r"><button class="ob-k jump" data-k="j" aria-label="Jump">⤒</button></div>`, 'ob-play');
    this.$ = { tip: h.querySelector('.ob-tip'), time: h.querySelector('.ob-time'), ban: h.querySelector('.ob-ban'), falls: h.querySelector('.ob-falls') };
    h.querySelector('[data-a=pause]').addEventListener('click', () => this.pause());
    h.querySelector('[data-a=edit]')?.addEventListener('click', () => { Audio.sfx('boop'); this.editHud(); });
    for (const k of h.querySelectorAll('.ob-k')) {
      const on = e => { e.preventDefault(); this.touch[k.dataset.k] = true; k.classList.add('on'); k.setPointerCapture?.(e.pointerId); };
      const off = () => { this.touch[k.dataset.k] = false; k.classList.remove('on'); };
      k.addEventListener('pointerdown', on); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) k.addEventListener(ev, off);
    }
    this.tip(what.kind === 'test' ? '🧪 Test run! Reach the 🏁 to make it shareable.' : AgeMode.id === 'little' ? '◀ ▶ to run, ⤒ to jump (twice for a double jump!)' : '◀ ▶ (or arrows) to run, ⤒ (or Space) to jump. Reach the 🏁!', 3.5);
    Audio.sfx('whoosh');
  }
  tip(msg, secs = 3) {
    if (!this.$?.tip) return;
    this.$.tip.textContent = msg; this.$.tip.hidden = false;
    clearTimeout(this.tipT); this.tipT = setTimeout(() => { if (this.$?.tip) this.$.tip.hidden = true; }, FAST ? 500 : secs * 1000);
  }
  pause() {
    if (this.state !== 'play') return;
    this.state = 'paused'; Audio.sfx('boop');
    const node = this.panel(`<h2>⏸ Paused</h2><div class="row"><button class="btn green big" data-a="go">▶ Keep going</button></div>
      <div class="row"><button class="btn ghost" data-a="again">🔄 Restart</button>${this.what.kind === 'test' ? '<button class="btn ghost" data-a="edit">✏️ Edit</button>' : ''}<button class="btn ghost" data-a="menu">📋 Menu</button></div>`, 'center');
    node.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a; if (!a) return;
      UI.close(node);
      if (a === 'go') this.state = 'play';
      if (a === 'again') this.play(this.what);
      if (a === 'edit') this.editHud();
      if (a === 'menu') this.menu();
    });
  }
  handle(ev) {
    switch (ev.e) {
      case 'jump': Audio.sfx('jump'); break;
      case 'bounce': Audio.sfx('boing'); Platform.haptic('light'); this.fx.push({ x: this.run.p.x, y: this.run.p.y, s: '💫', t: 0.8, size: 20 }); break;
      case 'banana': Audio.sfx('coin'); this.fx.push({ x: ev.x, y: ev.y, s: '+🍌', t: 1, size: 18 }); break;
      case 'checkpoint': Audio.sfx('chime'); Platform.haptic('light'); this.tip('🚩 Checkpoint! You\'ll come back here.', 2); break;
      case 'respawn': Audio.sfx('oops'); Platform.haptic('medium'); this.fx.push({ x: this.run.cp.x, y: this.run.cp.y - 20, s: '💨', t: 0.8, size: 30 }); this.tip(ev.why === 'lava' ? '🔥 Hot hot hot! Back to the flag.' : '🙈 Whoops! Back to the flag.', 1.6); break;
      case 'vanish': Audio.sfx('drip'); break;
      case 'finish': this.finish(); break;
    }
  }
  finish() {
    this.state = 'done';
    const r = this.run, v = this.v, w = this.what;
    Audio.sfx('fanfare'); Platform.haptic('success');
    for (let i = 0; i < 30; i++) this.fx.push({ x: r.p.x + (Math.random() - 0.5) * 200, y: r.p.y - 40 - Math.random() * 160, s: ['🎉', '⭐', '🍌', '✨'][i % 4], t: 1.6 + Math.random(), size: 20, vy: -60 - Math.random() * 80 });
    let coins = r.got.size, stars = 0, extra = '', firstStar = false;
    if (w.kind === 'starter') {
      const S = O.starterById(w.id), before = v.stars[S.id] || 0;
      stars = O.starsFor(r, S.par);
      if (!before) { coins += O.FIRST_COINS; firstStar = true; }
      v.stars[S.id] = Math.max(before, stars);
      v.best[S.id] = v.best[S.id] ? Math.min(v.best[S.id], r.time) : r.time;
      if (AgeMode.id === 'pro') Platform.gameCenter.submitScore('cab.obby.best', O.STARTERS.reduce((a, S2) => a + (v.best[S2.id] ? Math.round(1000 * S2.par / v.best[S2.id]) : 0), 0));
      extra = `⏱ Beat ${S.par} s for a ⭐`;
    } else {
      const m = w.kind === 'friend' ? v.played[w.i] : v.mine[w.i];
      if (m) {
        m.best = m.best ? Math.min(m.best, r.time) : r.time;
        if (w.kind !== 'friend' && !m.ok) { m.ok = true; if (!m.paid) { m.paid = true; coins += O.MADE_COINS; } extra = '✅ You beat your own obby: now you can share it!'; }
      }
    }
    if (coins) Economy.add(coins);
    Save.write();
    setTimeout(() => !this.exited && this.report({ r, stars, coins, extra, firstStar }), FAST ? 50 : 1100);
  }
  report({ r, stars, coins, extra }) {
    this.hudNode?.classList.remove('in');
    const w = this.what, i = w.kind === 'starter' ? O.STARTERS.findIndex(S => S.id === w.id) : -1;
    const next = i >= 0 ? O.STARTERS[i + 1] : null, m = w.kind === 'test' || w.kind === 'mine' ? this.v.mine[w.i] : null;
    const node = this.panel(`<h2>🏁 You made it!</h2>
      ${w.kind === 'starter' ? `<div class="fl-stars">${[1, 2, 3].map(k => `<span class="${k <= stars ? 'on' : ''}">⭐</span>`).join('')}</div>` : ''}
      <div class="fl-res"><span>⏱ ${r.time.toFixed(1)} s</span>${r.bananas ? `<span>🍌 ${r.got.size}/${r.bananas}</span>` : ''}<span>${r.falls ? `🔄 ${r.falls} ${r.falls === 1 ? 'try' : 'tries'}` : '🌟 No falls!'}</span></div>
      <p class="center">${coins ? `<b>+🪙 ${coins}</b>` : ''}</p>
      ${extra ? `<p class="center muted">${esc(extra)}</p>` : ''}
      <div class="row">
        <button class="btn ghost" data-a="again">🔄 Again</button>
        ${m ? '<button class="btn ghost" data-a="edit">✏️ Edit</button>' : ''}
        ${m?.ok ? '<button class="btn" data-a="share">📤 Share code</button>' : ''}
        <button class="btn ghost" data-a="menu">📋 Menu</button>
        ${next ? `<button class="btn green" data-a="next">▶ ${esc(next.c.name)}</button>` : ''}
      </div>`, 'center ob-done');
    node.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a; if (!a) return;
      if (a === 'share') return this.share(m);
      UI.close(node);
      if (a === 'again') this.play(w);
      if (a === 'next') this.play({ kind: 'starter', id: next.id });
      if (a === 'edit') { this.slot = w.i; this.course = O.copyCourse(m); this.undo = []; this.dirty = false; this.editHud(); }
      if (a === 'menu') this.menu();
    });
    resultsOffers(node, { coins, sel: '[data-a]:not([data-a="share"])' });
  }

  // ================= loop =================
  update(dt) {
    this.t += dt;
    for (const f of this.fx) { f.t -= dt; f.y += (f.vy ?? -30) * dt; }
    this.fx = this.fx.filter(f => f.t > 0);
    if (this.state !== 'play' || !this.run) return;
    const r = this.run;
    this.input.dir = (this.keys.r || this.touch.r ? 1 : 0) - (this.keys.l || this.touch.l ? 1 : 0);
    this.input.jump = !!(this.keys.j || this.touch.j);
    this.acc = (this.acc || 0) + Math.min(dt, 0.1);
    while (this.acc >= O.STEP && this.state === 'play') {
      O.step(r, this.bot ? this.bot(r) : this.input); this.acc -= O.STEP;
      for (const ev of r.events.splice(0)) this.handle(ev);
    }
    const W = this.game.view.w;
    const want = r.p.x - W * 0.4;
    this.camX += (Math.max(0, Math.min(this.course.w * T - W, want)) - this.camX) * Math.min(1, dt * 8);
    if (this.course.w * T < W) this.camX = -(W - this.course.w * T) / 2;
    if (this.$?.time) { this.$.time.textContent = r.time.toFixed(1); if (this.$.ban) this.$.ban.textContent = r.got.size; this.$.falls.textContent = r.falls; }
  }

  draw(ctx) {
    const W = this.game.view.w, H = this.game.view.h, t = this.t;
    const c = this.course || O.STARTERS[0].c, th = O.themeById(c.theme);
    const { k, oy } = this.view(), cam = this.state === 'menu' ? (t * 40) % Math.max(1, c.w * T - W) : this.camX;
    // sky + hills
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (th.id === 'space') { ctx.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { ell(ctx, ((i * 173.3 - cam * 0.1) % W + W) % W, (i * 97.1) % (H * 0.8), 1.4, 1.4); ctx.fill(); } }
    else for (let i = 0; i < 5; i++) cloud(ctx, ((i * 280 - cam * 0.2 - t * 8) % (W + 300) + W + 300) % (W + 300) - 150, 60 + (i % 3) * 50, 0.8, 0.8);
    ctx.fillStyle = th.hill; ctx.globalAlpha = 0.6;
    for (let i = -1; i < W / 260 + 2; i++) { const x = i * 260 - ((cam * 0.4) % 260); ell(ctx, x, H - 40, 170, 120); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(0, oy); ctx.scale(k, k); ctx.translate(-cam, 0);
    const run = this.run, x0 = Math.max(0, Math.floor(cam / T) - 1), x1 = Math.min(c.w - 1, Math.ceil((cam + W / k) / T) + 1);
    // editor grid
    if (this.state === 'edit') {
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(0, 0, c.w * T, O.ROWS * T);
      ctx.strokeStyle = 'rgba(74,59,42,.16)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = x0; x <= x1 + 1; x++) { ctx.moveTo(x * T, 0); ctx.lineTo(x * T, O.ROWS * T); }
      for (let y = 0; y <= O.ROWS; y++) { ctx.moveTo(x0 * T, y * T); ctx.lineTo((x1 + 1) * T, y * T); }
      ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.strokeRect(0, 0, c.w * T, O.ROWS * T);
    }
    for (let y = 0; y < O.ROWS; y++) for (let x = x0; x <= x1; x++) {
      const ch = c.rows[y][x]; if (ch === '.') continue;
      drawBlock(ctx, ch, x * T, y * T, t, { run, x, y, c, edit: this.state === 'edit' });
    }
    // sliders and lifts
    if (this.state === 'edit') {
      for (let y = 0; y < O.ROWS; y++) for (let x = x0; x <= x1; x++) {
        const ch = c.rows[y][x]; if (ch !== 'M' && ch !== 'W') continue;
        const m = { kind: ch, x0: x * T, y0: y * T, ph: 0 }, q = O.moverPos(m, t);
        ctx.setLineDash([6, 6]); ctx.strokeStyle = 'rgba(74,59,42,.5)'; ctx.lineWidth = 2;
        if (ch === 'M') ctx.strokeRect(x * T, y * T, 200, 14); else ctx.strokeRect(x * T, y * T - 160, 80, 174);
        ctx.setLineDash([]); drawMover(ctx, q.x, q.y, ch);
      }
    } else if (run) for (const m of run.movers) drawMover(ctx, m.x, m.y, m.kind);
    // the runner
    if (run) {
      const p = run.p, s = Save.data;
      const anim = !p.ground ? (p.vy < 0 ? 'jump' : 'fall') : Math.abs(p.vx) > 30 ? 'run' : 'idle';
      if (s.hero) { try { drawCharacter(ctx, s.hero, { x: p.x, y: p.y + 2, scale: 0.4, t, anim, facing: p.face, cos: s.cosmetics.equipped }); } catch { /* */ } }
      else { ctx.fillStyle = '#FFB35A'; rr(ctx, p.x - O.PW / 2, p.y - O.PH, O.PW, O.PH, 8); ctx.fill(); ctx.stroke(); }
    }
    for (const f of this.fx) { ctx.globalAlpha = Math.max(0, Math.min(1, f.t)); text(ctx, f.s, f.x, f.y, { size: f.size || 18, stroke: null }); }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}

// ---------- drawing the blocks ----------
function drawBlock(ctx, ch, x, y, t, o) {
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  const box = (fill, r = 6) => { ctx.fillStyle = fill; rr(ctx, x + 1, y + 1, T - 2, T - 2, r); ctx.fill(); ctx.stroke(); };
  switch (ch) {
    case 'G': {
      const top = o.c.rows[o.y - 1]?.[o.x];
      ctx.fillStyle = '#B07A4F'; ctx.fillRect(x, y, T, T); ctx.strokeRect(x, y, T, T);
      if (!top || !'GSIB><V'.includes(top)) { ctx.fillStyle = '#7FD17A'; rr(ctx, x - 1, y - 2, T + 2, 14, 6); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = 'rgba(74,59,42,.25)'; ell(ctx, x + 12, y + 26, 3, 2); ctx.fill(); ell(ctx, x + 28, y + 32, 2.5, 2); ctx.fill();
      return;
    }
    case 'S': box('#AEB7C4', 4); ctx.strokeStyle = 'rgba(74,59,42,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 2, y + T / 2); ctx.lineTo(x + T - 2, y + T / 2); ctx.moveTo(x + T / 2, y + 2); ctx.lineTo(x + T / 2, y + T / 2); ctx.moveTo(x + 10, y + T / 2); ctx.lineTo(x + 10, y + T - 2); ctx.stroke(); return;
    case 'I': box('#BFEAFF', 6); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.moveTo(x + 8, y + 8); ctx.lineTo(x + 20, y + 8); ctx.lineTo(x + 8, y + 22); ctx.fill(); return;
    case 'B': { const sq = 1 + Math.sin(t * 6 + x) * 0.05; ctx.save(); ctx.translate(x + T / 2, y + T); ctx.scale(1, sq); ctx.translate(-x - T / 2, -y - T); box('#B79CFF', 10); ctx.restore(); text(ctx, '⤒', x + T / 2, y + T / 2, { size: 20, color: '#fff', stroke: null }); return; }
    case '>': case '<': {
      box('#6E7891', 6); ctx.fillStyle = '#FFD84D'; const d = ch === '>' ? 1 : -1, off = ((t * 30) % 14) * d;
      for (let i = -1; i < 3; i++) { const ax = x + 6 + i * 14 + off; if (ax < x + 2 || ax > x + T - 10) continue; ctx.beginPath(); ctx.moveTo(ax + (d > 0 ? 0 : 8), y + 12); ctx.lineTo(ax + (d > 0 ? 8 : 0), y + 20); ctx.lineTo(ax + (d > 0 ? 0 : 8), y + 28); ctx.fill(); }
      return;
    }
    case 'V': {
      const st = o.run?.vanish[o.x + ',' + o.y];
      if (st?.gone) { ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(74,59,42,.35)'; ctx.strokeRect(x + 3, y + 3, T - 6, T - 6); ctx.setLineDash([]); return; }
      ctx.save(); if (st) ctx.translate(Math.sin(t * 60) * 2, 0); ctx.globalAlpha = st ? 0.6 : 0.9; box('#FFE3A3', 6); ctx.restore();
      ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(74,59,42,.5)'; ctx.strokeRect(x + 7, y + 7, T - 14, T - 14); ctx.setLineDash([]); return;
    }
    case 'L': {
      ctx.fillStyle = '#FF5A3C'; ctx.fillRect(x, y + 8, T, T - 8);
      ctx.fillStyle = '#FFB347'; ctx.beginPath(); ctx.moveTo(x, y + 12);
      for (let i = 0; i <= 8; i++) ctx.lineTo(x + i * 5, y + 8 + Math.sin(t * 4 + (x + i * 5) * 0.2) * 4);
      ctx.lineTo(x + T, y + T); ctx.lineTo(x, y + T); ctx.closePath(); ctx.globalAlpha = 0.7; ctx.fill(); ctx.globalAlpha = 1;
      if (Math.sin(t * 3 + x) > 0.8) { ctx.fillStyle = '#FFD84D'; ell(ctx, x + 20, y + 10 - (t * 20 % 10), 3, 3); ctx.fill(); }
      return;
    }
    case 'b': if (!o.run?.got.has(o.x + ',' + o.y)) banana(ctx, x + T / 2, y + T / 2 + Math.sin(t * 3 + x) * 3, 0.9, Math.sin(t * 2 + x) * 0.3); return;
    case 'C': {
      const got = o.run?.cps.has(o.x + ',' + o.y);
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 12, y + T); ctx.lineTo(x + 12, y + 2); ctx.stroke();
      ctx.fillStyle = got ? '#7CE8A3' : '#FF6B5E'; ctx.beginPath(); ctx.moveTo(x + 12, y + 2); ctx.lineTo(x + 34, y + 9 + Math.sin(t * 5) * 2); ctx.lineTo(x + 12, y + 17); ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); return;
    }
    case 'P': ctx.fillStyle = '#7CE8A3'; rr(ctx, x + 2, y + T - 10, T - 4, 10, 5); ctx.fill(); ctx.stroke(); if (o.edit) text(ctx, 'GO', x + T / 2, y + T / 2 - 2, { size: 14, color: '#2E8B5A', stroke: null }); return;
    case 'F': {
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 8, y + T); ctx.lineTo(x + 8, y - 30); ctx.stroke();
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { ctx.fillStyle = (i + j) % 2 ? '#3A3340' : '#fff'; ctx.fillRect(x + 8 + j * 7, y - 30 + i * 7 + Math.sin(t * 5 + j) * 1.5, 7, 7); }
      ctx.lineWidth = 2; ctx.strokeRect(x + 8, y - 30, 28, 21);
      text(ctx, '🏁', x + T / 2 + 8, y + T - 10, { size: 16, stroke: null }); return;
    }
    case 'M': case 'W': if (o.edit) return; return;
  }
}
function drawMover(ctx, x, y, kind) {
  ctx.fillStyle = kind === 'M' ? '#C98B52' : '#8EC9FF'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  rr(ctx, x, y, 80, 14, 6); ctx.fill(); ctx.stroke();
  text(ctx, kind === 'M' ? '↔' : '↕', x + 40, y + 7, { size: 12, color: '#fff', stroke: null });
}
