// 📮 The Lahore Daily Postcard, wired to the game: events from the streets, rooms and minigames
// tick off today's three little things. Counts only while your trip is in Lahore.
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { toast } from '../ui/Toast.js';
import { Economy } from '../systems/EconomySystem.js';
import { onEvent, today, REWARD } from './Postcard.js';
import { Nav } from '../hub/nav.js';

const state = () => { const g = (Save.data.games ||= {}); const l = (g.lahore ||= {}); return (l.postcard ||= { prog: {} }); };
export const postcardToday = () => today(state());
export const postcardDone = () => { today(state()); return !!state().done; };

export function postcardEvent(ev) {
  if (Nav.map !== 'lahore' || !Save.data) return;
  const st = state(), r = onEvent(st, ev);
  if (!r.ticked.length) return;
  const list = today(st), got = list.filter(t => t.have >= t.n).length;
  for (const t of r.ticked) toast(`📮 Postcard: ${t.icon} ${t.text} ✓ (${got}/3)`, 'good');
  if (r.complete) {
    Economy.add(REWARD); Audio.sfx('fanfare');
    setTimeout(() => toast(`📮 Today's Lahore postcard is complete! 🪙 +${REWARD} · postcards: ${st.cards}`, 'gold'), 900);
  }
  Save.write();
}

// once a day, the first time you step out into Lahore
export function postcardHello() {
  const st = state(), list = today(st);
  if (st.shown === st.day || st.done) return;
  st.shown = st.day; Save.write();
  setTimeout(() => toast(`📮 Today's postcard: ${list.map(t => `${t.icon} ${t.text}`).join(' · ')} (just for fun!)`), 2200);
}
