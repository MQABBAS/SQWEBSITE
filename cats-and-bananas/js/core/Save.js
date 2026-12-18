// Progress is saved on the device (localStorage, mirrored to native storage in the app).
// v2 holds up to 4 player profiles. Save.data is always the ACTIVE player's data, so game
// code reads and writes Save.data exactly as before. Save.device is shared by everyone.
import { Platform } from '../platform/Platform.js';

const KEY_V1 = 'cats-and-bananas-save-v1';
const KEY = 'cats-and-bananas-save-v2';
const KEY_BAK = KEY + '-backup';   // 💾 a second copy, so a broken save can always be rescued
export const SAVE_KEYS = [KEY];
export const MAX_PROFILES = 4;

export const VERSION = 3;
const DEFAULT = {
  version: VERSION,
  ageMode: 'explorer',  // little | explorer | pro
  bananaStars: 0,       // ⭐ earned in any game
  games: {},            // per-game records for the newer games { dash: { best: 0 } }
  hero: null, // the crew member you're playing: { type: 'cat'|'chicken'|'dog'|…, pattern, colors, look, voice, name }
  // v3 "mine": what travels with you, even into a friend's world
  crew: [],             // up to 4 crew members; hero is always crew[activeCrew]
  activeCrew: 0,
  mine: { phrases: {}, helperStars: 0, items: {} },
  // v3 "my world": your own world's changes from the seed (only loaded when you host)
  myWorld: { town: { pos: null, clock: 540 }, diff: {}, quests: { active: {}, done: [], track: null }, onboard: { started: false, done: false }, passport: false, maps: {} },   // maps: other cities { lahore: { pos, clock, diff } }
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

export const MAX_CREW = 4;

// v2 → v3: the single hero becomes crew member #1 (and stays linked as Save.data.hero)
export function migrate(p) {
  if (!Array.isArray(p.crew)) p.crew = [];
  if (p.hero && !p.crew.length) p.crew = [p.hero];
  p.activeCrew = Math.max(0, Math.min(p.crew.length - 1, p.activeCrew | 0));
  if (p.crew.length) p.hero = p.crew[p.activeCrew];
  p.version = VERSION;
  return p;
}
// keep hero and crew in step (some screens replace Save.data.hero with a new object)
function link(p) {
  if (!p.hero) return;
  if (!p.crew.length) { p.crew = [p.hero]; p.activeCrew = 0; }
  else if (p.crew[p.activeCrew] !== p.hero) p.crew[p.activeCrew] = p.hero;
}

function freshRoot(profile) {
  return { version: VERSION, savedAt: Date.now(), active: 'p1', order: ['p1'], profiles: { p1: profile || structuredClone(DEFAULT) }, device: { ...DEVICE, created: Date.now() } };
}

export const Save = {
  root: freshRoot(),
  data: null,
  device: null,
  load() {
    let root = null;
    try { root = JSON.parse(Platform.store.get(KEY)); } catch { root = null; }
    if (!root?.profiles) { try { const b = JSON.parse(Platform.store.get(KEY_BAK)); if (b?.profiles) { root = b; this.rescued = true; } } catch { /* no backup */ } }
    if (!root?.profiles) {
      // first run of v2: bring the old single save in as player 1
      let v1 = null;
      try { v1 = JSON.parse(Platform.store.get(KEY_V1)); } catch { v1 = null; }
      root = freshRoot(v1 ? merge(DEFAULT, v1) : null);
      if (v1) root.profiles.p1.version = 2;
    }
    for (const id of Object.keys(root.profiles)) root.profiles[id] = migrate(merge(DEFAULT, root.profiles[id]));
    root.version = VERSION;
    root.order = (root.order || Object.keys(root.profiles)).filter(id => root.profiles[id]);
    if (!root.order.length) { root = freshRoot(); }
    if (!root.profiles[root.active]) root.active = root.order[0];
    root.device = merge(DEVICE, root.device);
    this.root = root;
    this.bind();
    return this.data;
  },
  bind() { this.data = this.root.profiles[this.root.active]; this.device = this.root.device; },
  // 👫 crew: switch who you play, add someone new
  setCrew(i) {
    const p = this.data; link(p);
    if (!p.crew[i]) return false;
    p.activeCrew = i; p.hero = p.crew[i];
    this.write(); return true;
  },
  addCrew(hero) {
    const p = this.data; link(p);
    if (p.crew.length >= MAX_CREW) return false;
    p.crew.push(hero); p.activeCrew = p.crew.length - 1; p.hero = hero;
    this.write(); return true;
  },
  write() {
    for (const p of Object.values(this.root.profiles)) link(p);
    this.root.savedAt = Date.now();
    const json = JSON.stringify(this.root);
    Platform.store.set(KEY, json);
    // keep a backup copy, refreshed every couple of minutes
    if (!this.bakAt || this.root.savedAt - this.bakAt > 120000) { this.bakAt = this.root.savedAt; try { Platform.store.set(KEY_BAK, json); } catch { /* full */ } }
  },
  // 💾 a backup code you can copy somewhere safe, and put back later (or on another device)
  exportCode() {
    this.write();
    const bytes = new TextEncoder().encode(JSON.stringify(this.root));
    let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return 'CB1:' + btoa(bin);
  },
  importCode(code) {
    try {
      const m = String(code).trim().replace(/\s+/g, '').match(/^CB1:(.+)$/); if (!m) return false;
      const bin = atob(m[1]), bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
      const root = JSON.parse(new TextDecoder().decode(bytes));
      if (!root?.profiles || !Object.keys(root.profiles).length) return false;
      try { Platform.store.set(KEY_BAK, Platform.store.get(KEY) || ''); } catch { /* ignore */ }
      Platform.store.set(KEY, JSON.stringify(root)); this.load(); this.write(); return true;
    } catch { return false; }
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
