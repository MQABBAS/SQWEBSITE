// ⭐ Banana Stars: one score across every game. Worked out from each game's own records,
// so old progress counts and games don't need to report anything. Bonus stars (daily
// challenges) are stored in Save.data.games.hub.bonus.
import { Save } from '../core/Save.js';
import { GAMES } from './GameRegistry.js';
import { hash } from '../games/rally/Terrain.js';

const hub = () => (Save.data.games.hub ||= { bonus: 0, seen: 0, daily: {} });

const SOURCES = {
  story: s => Object.values(s.stars || {}).reduce((a, b) => a + (b || 0), 0),
  rally: s => Math.floor(Object.values(s.rally?.best || {}).reduce((a, b) => a + b, 0) / 200) + Math.min(10, Math.floor((s.rally?.flips || 0) / 5)),
  build: s => (s.buildWorld ? 2 : 0),
  dash: s => Math.floor((s.games.dash?.best || 0) / 500),
  blockpop: s => Math.floor((s.games.blockpop?.best || 0) / 1000),
  party: s => Math.min(15, s.games.party?.wins || 0),
  arcade: s => Object.keys(s.games.arcade?.best || {}).length,
  garden: s => Math.min(28, Math.floor(Object.values(s.games.garden?.book || {}).reduce((a, b) => a + b.length, 0) / 3)),
  bridge: s => Math.min(36, Math.floor(Object.values(s.games.bridge?.stars || {}).reduce((a, b) => a + (b || 0), 0) / 2)),
  airport: s => Object.keys(s.games.airport?.stamps || {}).length,
  hangar: s => { const h = s.games.airport?.hangar; return Math.min(6, Math.min(3, h?.made || 0) + (h?.owned?.length || 0)); },
  tower: s => Math.min(24, Object.values(s.games.airport?.tower?.stars || {}).reduce((a, b) => a + (b || 0), 0)),
  fly: s => Math.min(18, Object.values(s.games.airport?.fly?.stars || {}).reduce((a, b) => a + (b || 0), 0)),
  obby: s => Math.min(24, Object.values(s.games.obby?.stars || {}).reduce((a, b) => a + (b || 0), 0) + Math.min(6, (s.games.obby?.mine || []).filter(m => m.ok).length)),
  guess: s => Math.min(10, s.games.guess?.played || 0),
  artstudio: s => { const g = s.games.artstudio; if (!g) return 0; return Math.min(20, g.saved || 0); },
  fishing: s => { const g = s.games.fishing; if (!g) return 0; return Object.keys(g.book || {}).length; },
  karts: s => { const g = s.games.karts; if (!g) return 0; return Object.values(g.best || {}).reduce((a, b) => a + b, 0); },
  rescue: s => { const g = s.games.rescue; if (!g) return 0; return Math.min(20, Math.floor((g.stars || 0) / 5)); },
  dino: s => { const g = s.games.dino; if (!g) return 0; return Math.min(18, Object.values(g.done || {}).reduce((a, b) => a + b, 0)); },
  salon: s => { const g = s.games.salon; if (!g) return 0; return Math.min(20, Math.floor((g.stars || 0) / 7) + Math.min(2, (g.wall || []).length)); },
  bakery: s => { const g = s.games.bakery; if (!g) return 0; return Math.min(20, Math.floor((g.stars || 0) / 8)); },
  vet: s => { const g = s.games.vet; if (!g) return 0; return Math.min(20, Math.floor((g.stars || 0) / 6)); },
  stables: s => { const g = s.games.stables; if (!g) return 0; const r = g.rosettes || {}; return Math.min(20, (r.gold || 0) * 2 + (r.silver || 0) + (g.trailsDone?.length || 0) + Math.min(3, (g.horses?.length || 1) - 1)); },
  doodle: s => Math.min(6, (s.games.doodle?.cars?.length || 0) + (s.games.doodle?.hats?.length || 0)),
};

// island decorations that appear as you collect stars
export const DECOR = [
  { at: 3, id: 'palms', name: 'Palm trees' },
  { at: 8, id: 'fountain', name: 'Banana fountain' },
  { at: 15, id: 'lighthouse', name: 'Lighthouse' },
  { at: 25, id: 'balloon', name: 'Hot-air balloon' },
  { at: 40, id: 'statue', name: 'Golden banana statue' },
  { at: 60, id: 'rainbow', name: 'Rainbow' },
  { at: 90, id: 'fireworks', name: 'Fireworks every night' },
];

function today() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }

export const Stars = {
  bySource() {
    const s = Save.data, out = {};
    for (const [k, f] of Object.entries(SOURCES)) { try { out[k] = f(s) || 0; } catch { out[k] = 0; } }
    out.bonus = hub().bonus || 0;
    return out;
  },
  total() { return Object.values(this.bySource()).reduce((a, b) => a + b, 0); },
  // call when the island opens: returns how many new stars since last time, and new decorations
  sync() {
    const h = hub(), total = this.total(), before = h.seen || 0;
    const fresh = DECOR.filter(d => d.at > before && d.at <= total);
    h.seen = total; Save.data.bananaStars = total;
    Save.write();
    return { total, gained: Math.max(0, total - before), fresh, firstVisit: before === 0 && total > 0 };
  },
  decor() { const t = Save.data.bananaStars || 0; return new Set(DECOR.filter(d => d.at <= t).map(d => d.id)); },
  next() { const t = Save.data.bananaStars || 0; return DECOR.find(d => d.at > t) || null; },

  // 📅 today's island challenge: play two different games
  daily() {
    const key = today(), h = hub();
    if (h.daily.date !== key) {
      const pool = GAMES.filter(g => g.scene).map(g => g.id);
      let seed = 0; for (const ch of key) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
      const a = pool[Math.floor(hash(seed, 1) * pool.length)];
      const rest = pool.filter(id => id !== a);
      const b = rest[Math.floor(hash(seed, 2) * rest.length)];
      h.daily = { date: key, games: [a, b], played: [], claimed: false, reward: 3 };
    }
    return h.daily;
  },
  played(gameId) {
    const d = this.daily();
    if (d.games.includes(gameId) && !d.played.includes(gameId)) { d.played.push(gameId); Save.write(); }
  },
  claim() {
    const d = this.daily();
    if (d.claimed || !d.games.every(g => d.played.includes(g))) return 0;
    d.claimed = true; hub().bonus = (hub().bonus || 0) + d.reward; Save.write();
    return d.reward;
  },
};
