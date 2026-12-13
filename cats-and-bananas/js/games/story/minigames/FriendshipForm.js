import { Input } from '../../../core/Input.js';
import { Audio } from '../../../core/Audio.js';
import { Save } from '../../../core/Save.js';
import { UI, el, esc } from '../../../ui/UIManager.js';

// Level 2: your new buddy hands you a Friendship Form. Tap answers (or type your own).
// The answers are saved and your buddy uses them in chats for the rest of the game.
const Q = [
  { key: 'age', label: '🎂 How old are you?', opts: ['4', '5', '6', '7', '8', '9', '10', '11', '12+'] },
  { key: 'food', label: '🍽️ Favourite food', opts: [['🍌', 'bananas'], ['🍕', 'pizza'], ['🍓', 'strawberries'], ['🍪', 'cookies'], ['🍝', 'spaghetti'], ['🥞', 'pancakes']], own: true },
  { key: 'drink', label: '🥤 Favourite drink', opts: [['🥛', 'milk'], ['🧃', 'apple juice'], ['🍊', 'orange juice'], ['💧', 'water'], ['🍫', 'hot chocolate'], ['🍌', 'banana smoothie']], own: true },
  { key: 'color', label: '🎨 Favourite colour', colors: [['red', '#FF6B6B'], ['orange', '#FF9F43'], ['yellow', '#FFD84D'], ['green', '#7CE8A3'], ['blue', '#5BC0EB'], ['purple', '#B79CFF'], ['pink', '#FF8FB1']] },
  { key: 'catchphrase', label: '💬 Your catchphrase', opts: ['Banana-tastic!', 'Purr-fect!', "Let's gooo!", 'Easy peasy!', 'Yippee!'], own: true },
];

export class FriendshipForm {
  constructor(scene) {
    this.scene = scene;
    scene.paused = true;
    Input.releaseAll();
    const prev = Save.data.form || {};
    const ans = { age: prev.age || '7', food: prev.food || 'bananas', drink: prev.drink || 'milk', color: prev.color || 'yellow', catchphrase: prev.catchphrase || 'Banana-tastic!' };
    const buddy = scene.buddyInfo.name;
    const rows = Q.map(q => {
      let inner = '';
      if (q.colors) inner = `<div class="swatches">${q.colors.map(([n, c]) => `<button class="swatch" data-k="${q.key}" data-v="${n}" style="background:${c}" aria-label="${n}"></button>`).join('')}</div>`;
      else inner = `<div class="chips">${q.opts.map(o => {
        const [ico, v] = Array.isArray(o) ? o : ['', o];
        return `<button class="chip" data-k="${q.key}" data-v="${esc(v)}">${ico ? `<span class="ico">${ico}</span>` : ''}${esc(v)}</button>`;
      }).join('')}${q.own ? `<input class="own" data-k="${q.key}" maxlength="22" placeholder="✏️ or type…">` : ''}</div>`;
      return `<div class="q"><h3>${q.label}</h3>${inner}</div>`;
    }).join('');
    this.node = el(`<div class="screen overlay"><div class="panel form-panel">
      <h2>📝 ${esc(buddy)}'s Friendship Form</h2>
      <p class="center muted">Name: <b class="nm"></b> · tap your answers!</p>
      ${rows}
      <div class="spacer"></div><div class="row"><button class="btn big green" data-ok>💛 Be friends!</button></div></div></div>`);
    this.node.querySelector('.nm').textContent = scene.hero.name;
    const mark = () => {
      this.node.querySelectorAll('[data-v]').forEach(b => b.classList.toggle(b.classList.contains('swatch') ? 'sel' : 'on', ans[b.dataset.k] === b.dataset.v));
    };
    this.node.addEventListener('click', e => {
      const b = e.target.closest('[data-v]');
      if (b) {
        ans[b.dataset.k] = b.dataset.v; Audio.sfx('pop');
        const own = this.node.querySelector(`.own[data-k="${b.dataset.k}"]`); if (own) own.value = '';
        mark(); return;
      }
      if (e.target.closest('[data-ok]')) this.submit(ans);
    });
    this.node.addEventListener('input', e => {
      const i = e.target.closest('.own');
      if (i && i.value.trim()) { ans[i.dataset.k] = i.value.trim(); mark(); }
    });
    this.node.addEventListener('keydown', e => e.stopPropagation());
    mark();
    UI.overlay(this.node);
  }

  submit(ans) {
    if (this.done) return;
    this.done = true;
    Save.data.form = { ...ans, name: this.scene.hero.name };
    Save.write();
    Audio.sfx('chime');
    UI.close(this.node);
    this.scene.paused = false;
    this.scene.endMini();
  }

  update() {}
  destroy() { if (!this.done) this.node?.remove(); }
}
