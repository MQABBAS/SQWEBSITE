// Global tuning values. Change numbers here to rebalance the game.
const params = new URLSearchParams(location.search);

// ?fast  → short timers (handy for testing)
export const FAST = params.has('fast');

export const CONFIG = {
  VIEW_H: 540,            // virtual screen height; width adapts to the device
  GROUND_Y: 450,          // y of the street sidewalk
  GRAVITY: 1500,
  WALK_SPEED: 190,        // px/s
  SPRINT_MULT: 1.8,
  JUMP_HEIGHT: 46,        // normal jump height in px
  BOUNCY_MULT: 10,        // Level 1: jump 10x higher
  MAX_JUMP: 380,          // keep the hero on screen
  ONION: { speed: 3, jump: 1.5, seconds: 30 },
  NEEDS_MINUTES: 8,       // full bar → empty
  CALM_MULT: 3,           // calm mode: needs drain 3x slower
  COINS_PER_TASK: 50,
  SCIENTIST: { sleep: 5, warn: 1, look: 2 }, // seconds per phase
  BOLTS: 20,
  CAUGHT_PENALTY: 3,
  TIMER_SCALE: FAST ? 0.05 : 1,
};
