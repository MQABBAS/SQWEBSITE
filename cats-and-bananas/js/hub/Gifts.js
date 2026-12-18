// 📬 Friendly post that never runs out: a free gift every Friday, and a "welcome back" gift after
// three days away. Nothing is lost by missing a day; post just waits for you in the post box.
import { Save } from '../core/Save.js';
import { Data } from '../core/Assets.js';
import { Audio } from '../core/Audio.js';
import { Economy } from '../systems/EconomySystem.js';
import { UI, el, esc } from '../ui/UIManager.js';

const day = d => d.toISOString().slice(0, 10);
// the Friday of this week (or the last Friday), as a date key
export function fridayKey(now = new Date()) { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 2) % 7)); return day(d); }
export function giftState(s = Save.data) { return (s.gifts ||= { friday: null, seen: null, pending: [] }); }

// called on the island: works out what post is waiting (pure apart from the save)
export function checkPost(now = new Date(), s = Save.data) {
  const g = giftState(s), fk = fridayKey(now);
  if (g.friday == null) g.friday = now.getDay() === 5 ? '' : fk;   // a new player gets the next Friday's post (or today's)
  if (g.friday < fk) { g.friday = fk; if (!g.pending.includes('friday')) g.pending.push('friday'); }
  if (g.seen && now - g.seen > 3 * 86400000 && !g.pending.includes('welcome')) g.pending.push('welcome');
  g.seen = +now; Save.write?.();
  return g.pending.length;
}
function pickCosmetic(s) {
  const free = (Data.cosmetics || []).filter(c => c.price && !s.cosmetics.owned.includes(c.id)).sort((a, b) => a.price - b.price);
  return free.length ? free[Math.floor(Math.random() * Math.min(4, free.length))] : null;
}
export function openPost(onDone) {
  const s = Save.data, g = giftState(s); if (!g.pending.length) return;
  const kind = g.pending.shift(), c = pickCosmetic(s), coins = kind === 'friday' ? 60 : 100;
  if (c) s.cosmetics.owned.push(c.id); Economy.add(coins); Save.write();
  const node = el(`<div class="screen overlay"><div class="panel has-close center post-panel"><button class="close-x" aria-label="Close">✕</button>
    <div class="post-env">📬</div><h2>${kind === 'friday' ? 'Friday Post!' : 'Welcome back!'}</h2>
    <p>${kind === 'friday' ? 'Every Friday the post cat brings a little present.' : 'We missed you! Here’s something for coming back.'}</p>
    <div class="post-gift">${c ? `<span>${c.icon}</span><b>${esc(c.name)}</b><small>Wear it in the 👗 Wardrobe</small>` : ''}<span>🪙</span><b>+${coins} coins</b></div>
    <div class="row"><button class="btn green" data-ok>🎉 Thank you!</button></div></div></div>`);
  Audio.sfx('fanfare');
  node.addEventListener('click', e => { if (e.target.closest('[data-ok],.close-x')) { UI.close(node); onDone?.(); } });
  UI.overlay(node);
}
// a little post-box button on screen while there is post
export function postButton(host, onChange) {
  const n = giftState().pending.length; if (!n) return null;
  const b = el(`<button class="post-btn" aria-label="Open your post">📬<i>${n}</i></button>`);
  b.onclick = () => { b.remove(); openPost(() => { const nb = postButton(host, onChange); onChange?.(nb); }); };
  host.appendChild(b); return b;
}
