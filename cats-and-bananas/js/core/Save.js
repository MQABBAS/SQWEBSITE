// Progress is saved on the device (localStorage, mirrored to native storage in the app).
// v2 holds up to 4 player profiles. Save.data is always the ACTIVE player's data, so game
// code reads and writes Save.data exactly as before. Save.device is shared by everyone.
import { Platform } from '../platform/Platform.js';

const KEY_V1 = 'cats-and-bananas-save-v1';
const KEY = 'cats-and-bananas-save-v2';
export const SAVE_KEYS = [KEY];
export const MAX_PROFILES = 4;

const DEFAULT = {
  version: 2,
  ageMode: 'explorer',  // little | explorer | pro
  bananaStars: 0,       // ⭐ earned in any game
  games: {},            // per-game records for the newer games { dash: { best: 0 } }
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

const DEVICE = { pass: false, created: 0 };

function freshRoot(profile) {
  return { version: 2, savedAt: Date.now(), active: 'p1', order: ['p1'], profiles: { p1: profile || structuredClone(DEFAULT) }, device: { ...DEVICE, created: Date.now() } };
}

export const Save = {
  root: freshRoot(),
  data: null,
  device: null,
  load() {
    let root = null;
    try { root = JSON.parse(Platform.store.get(KEY)); } catch { root = null; }
    if (!root?.profiles) {
      // first run of v2: bring the old single save in as player 1
      let v1 = null;
      try { v1 = JSON.parse(Platform.store.get(KEY_V1)); } catch { v1 = null; }
      root = freshRoot(v1 ? merge(DEFAULT, v1) : null);
      if (v1) root.profiles.p1.version = 2;
    }
    for (const id of Object.keys(root.profiles)) root.profiles[id] = merge(DEFAULT, root.profiles[id]);
    root.order = (root.order || Object.keys(root.profiles)).filter(id => root.profiles[id]);
    if (!root.order.length) { root = freshRoot(); }
    if (!root.profiles[root.active]) root.active = root.order[0];
    root.device = merge(DEVICE, root.device);
    this.root = root;
    this.bind();
    return this.data;
  },
  bind() { this.data = this.root.profiles[this.root.active]; this.device = this.root.device; },
  write() {
    this.root.savedAt = Date.now();
    Platform.store.set(KEY, JSON.stringify(this.root));
  },
  // erase the ACTIVE player's progress (keeps their settings)
  reset() {
    const settings = this.data.settings;
    this.root.profiles[this.root.active] = structuredClone(DEFAULT);
    this.bind();
    this.data.settings = settings;
    this.write();
  },
  // 👫 players on this device
  get activeId() { return this.root.active; },
  profiles() {
    return this.root.order.map(id => {
      const p = this.root.profiles[id];
      return { id, name: p.hero?.name || 'New player', hero: p.hero, ageMode: p.ageMode, stars: p.bananaStars, active: id === this.root.active };
    });
  },
  addProfile(ageMode = 'explorer') {
    if (this.root.order.length >= MAX_PROFILES) return null;
    let n = 1; while (this.root.profiles['p' + n]) n++;
    const id = 'p' + n;
    const p = structuredClone(DEFAULT);
    p.ageMode = ageMode;
    p.settings = structuredClone(this.data.settings); // same sound settings as whoever made it
    this.root.profiles[id] = p;
    this.root.order.push(id);
    this.switchTo(id);
    return id;
  },
  switchTo(id) {
    if (!this.root.profiles[id]) return false;
    this.root.active = id;
    this.bind();
    this.write();
    return true;
  },
  removeProfile(id) {
    if (this.root.order.length <= 1 || !this.root.profiles[id]) return false;
    delete this.root.profiles[id];
    this.root.order = this.root.order.filter(o => o !== id);
    if (this.root.active === id) this.root.active = this.root.order[0];
    this.bind();
    this.write();
    return true;
  },
};
