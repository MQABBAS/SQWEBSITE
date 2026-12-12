// Progress is saved in the browser with localStorage.
const KEY = 'cats-and-bananas-save-v1';

const DEFAULT = {
  version: 1,
  hero: null, // { type: 'cat'|'chicken', pattern, colors: {main, second, third}, name }
  form: {},
  coins: 0,
  hearts: 0,
  inventory: { banana: 0, water: 0, onion: 0 },
  levelUnlocked: 1,
  levelsDone: [],
  powers: { earth: 0, wind: 0, water: 0, space: 0 }, // 0 = locked, 1–4 = power level
  cosmetics: { owned: [], equipped: { hat: null, face: null, eyes: null, neck: null, aura: null } },
  missedBoxLevel1: null,
  pets: { owned: [], active: null, love: {} }, // pets that follow you around
  friends: [],          // everyone you have met (Journal)
  notes: [],            // hidden lab notes found (level numbers)
  stars: {},            // best stars per level { 1: 3 }
  house: { owned: [], slots: [null, null, null, null, null, null] },
  endingSeen: false,
  alien: { level: null, beaten: false, wins: 0, best: null }, // 👽 which level Zorgax attacks
  story: {},
  blocks: {},           // 🧱 Chapter 3 block inventory { planks: 12 }
  tools: {},            // ⛏️ { woodPick: true }
  shards: [],           // 💖 Builder's Heart shards found (level numbers)
  buildWorld: '',       // My Build World (saved blocks)
  rally: { vehicle: 'buggy', owned: ['buggy'], upgrades: {}, worlds: ['meadow'], world: 'meadow', best: {}, daily: {}, totalM: 0, flips: 0, runs: 0, milestones: [] }, // 🏁 Hill Rally
  unicorns: { friends: [], active: null, mode: 'home' }, // 🦄 unicorn friends; mode: walk | ride | home
  settings: { music: true, sfx: true, vibration: true, bigButtons: false, calmMode: false, aliens: true },
};

function merge(def, obj) {
  if (!obj || typeof obj !== 'object') return structuredClone(def);
  const out = structuredClone(def);
  for (const k of Object.keys(obj)) {
    const d = def[k];
    if (d && typeof d === 'object' && !Array.isArray(d) && obj[k] && typeof obj[k] === 'object') out[k] = merge(d, obj[k]);
    else out[k] = obj[k];
  }
  return out;
}

export const Save = {
  data: structuredClone(DEFAULT),
  load() {
    try { this.data = merge(DEFAULT, JSON.parse(localStorage.getItem(KEY))); }
    catch { this.data = structuredClone(DEFAULT); }
    return this.data;
  },
  write() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* storage full or blocked */ }
  },
  reset() {
    const settings = this.data.settings;
    try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
    this.data = structuredClone(DEFAULT);
    this.data.settings = settings;
    this.write();
  },
};
