// 👔 Uniforms for every role. While you work in a career your character wears its uniform
// automatically (police blue, the detective's coat, the star's sparkle, the mayor's suit and sash).
// You can also pick one yourself, or wear your own clothes, from the career desk.
// People change their whole outfit; animals get the hat and the badge. A hijab or turban always stays.
import { Save } from '../core/Save.js';
import { careerNow, careerSave } from './CareerUI.js';

export const UNIFORMS = {
  police: { icon: '👮', name: 'Police uniform', hat: 'policeCap', neck: 'policeBadge', person: { main: '#2F57A8', third: '#1E2F55', cap: '#1E2F55' } },
  detective: { icon: '🕵️', name: 'Detective coat', hat: 'detectiveHat', neck: 'detectiveCoat', person: { main: '#B9895A', third: '#4A3B2A' } },
  celebrity: { icon: '🌟', name: 'Star outfit', hat: null, eyes: 'sunglasses', neck: 'starCape', person: { main: '#E0457B', third: '#2A1E3A' } },
  mayor: { icon: '🏛️', name: 'Mayor’s grey suit', hat: null, neck: 'mayorTie', person: { main: '#A3A9B3', third: '#A3A9B3', sash: true, waistcoat: '#8C929D' } },
  journalist: { icon: '🎤', name: 'Press vest', hat: null, neck: 'pressVest', person: { main: '#F2F2F2', third: '#3A4A66' } },
};

// which uniform to wear now: the setting is 'auto' (the career you are working in), 'none', or an id
export function uniformNow() {
  if (!Save.data?.games) return null;
  const s = careerSave(), pick = s.uniform || 'auto';
  if (pick === 'none') return null;
  if (pick !== 'auto') return UNIFORMS[pick] ? pick : null;
  const c = careerNow();
  return c?.m?.career || s.role || null;
}
export function setUniform(id) { careerSave().uniform = id; Save.write(); }

// the hero and cosmetics to draw, with the uniform on top
export function dressed(hero, cos, id = uniformNow()) {
  const U = UNIFORMS[id]; if (!U || !hero) return { hero, cos };
  const c2 = { ...(cos || {}) };
  if (U.hat !== undefined) c2.hat = U.hat; if (U.neck) c2.neck = U.neck; if (U.eyes) c2.eyes = U.eyes;
  if (hero.type !== 'person') return { hero, cos: c2 };
  const L = { ...(hero.look || {}) }, P = U.person;
  const keepHead = L.headwear === 'hijab' || L.headwear === 'turban';
  L.outfit = 'tee'; L.dupatta = null; L.sash = !!P.sash; L.waistcoat = P.waistcoat || null;
  if (P.cap && !keepHead) { L.headwear = 'cap'; L.hijabColor = P.cap; c2.hat = null; }
  if (keepHead) c2.hat = null;   // nothing on top of a hijab or a turban
  return { hero: { ...hero, look: L, colors: { ...hero.colors, main: P.main, third: P.third, ...(P.second ? { second: P.second } : {}) } }, cos: c2 };
}
