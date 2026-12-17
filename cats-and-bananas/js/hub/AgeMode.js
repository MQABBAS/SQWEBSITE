// 🐣 😺 🔥 One game, every age. Each player picks a mode; games ask tune(gameId) for their numbers.
import { Save } from '../core/Save.js';
import { applySettings } from '../ui/Settings.js';

export const MODES = {
  little: { id: 'little', icon: '🐣', name: 'Little', ages: '4–6', text: 'No game over, big buttons, gentle pace.' },
  explorer: { id: 'explorer', icon: '😺', name: 'Explorer', ages: '7–11', text: 'The normal game. Just right.' },
  pro: { id: 'pro', icon: '🔥', name: 'Pro', ages: '12+', text: 'Faster, harder, leaderboards and records.' },
};

// per-game tuning; games read only the keys they care about
const TUNE = {
  rally: { little: { fuel: 1.35, tip: 0.9 }, explorer: { fuel: 1, tip: 1.2 }, pro: { fuel: 0.85, tip: 1.4 } }, // tip: how easily the car wheelies and spins
  dash: { little: { speed: 0.75, lives: 99 }, explorer: { speed: 1, lives: 2 }, pro: { speed: 1.25, lives: 1 } },
  party: { little: { speed: 0.8 }, explorer: { speed: 1 }, pro: { speed: 1.2 } },
};

export const AgeMode = {
  get id() { return MODES[Save.data.ageMode] ? Save.data.ageMode : 'explorer'; },
  get mode() { return MODES[this.id]; },
  is(id) { return this.id === id; },
  tune(gameId) { return { ...(TUNE[gameId]?.[this.id] || {}) }; },
  // switching mode also flips the matching comfort settings (players can still change them)
  set(id) {
    if (!MODES[id]) return;
    Save.data.ageMode = id;
    Save.data.settings.calmMode = id === 'little';
    Save.data.settings.bigButtons = id === 'little';
    Save.write();
    applySettings();
  },
};
