// 🎨 Graphics quality: Low / High / MAX. "Auto" picks one from the device and then watches
// the first few seconds of walking: if frames are slow it steps down one level, so older
// iPads stay smooth and new ones get everything. View only.
import { Save } from '../core/Save.js';

export const LEVELS = ['low', 'high', 'max'];
export const LABEL = { low: '🐢 Low', high: '✨ High', max: '🚀 MAX' };

function guess() {
  const n = typeof navigator !== 'undefined' ? navigator : {};
  const cores = n.hardwareConcurrency || 4, mem = n.deviceMemory || 4;
  if (cores <= 2 || mem <= 2) return 'low';
  if (cores >= 8 && mem >= 4) return 'max';
  return 'high';
}

// the level to draw with right now
export function gfx() {
  const s = Save.data?.settings; if (!s) return 'high';
  if (!s.gfxMode) s.gfxMode = 'auto';
  if (s.gfxMode !== 'auto') return s.gfxMode;
  if (!LEVELS.includes(s.gfx)) s.gfx = guess();
  return s.gfx;
}
export const atLeast = lv => LEVELS.indexOf(gfx()) >= LEVELS.indexOf(lv);

// set by the player: 'auto' | 'low' | 'high' | 'max'
export function setGfx(mode) {
  const s = Save.data.settings; s.gfxMode = mode;
  if (mode !== 'auto') s.gfx = mode; else s.gfx = guess();
  Save.write();
}

// the frame-time check: feed it frame times (ms) while a world scene runs. After ~3 s it may
// step "auto" down a level. Returns the new level when it changed.
export class FrameWatch {
  constructor() { this.n = 0; this.sum = 0; this.done = false; }
  feed(ms) {
    if (this.done || Save.data?.settings?.gfxMode !== 'auto') return null;
    if (ms > 200) return null;                 // a hiccup (tab switch, loading), not the real speed
    this.n++; this.sum += ms;
    if (this.n < 180) return null;
    this.done = true;
    const avg = this.sum / this.n, i = LEVELS.indexOf(gfx());
    if (avg > 26 && i > 0) { Save.data.settings.gfx = LEVELS[i - 1]; Save.write(); return LEVELS[i - 1]; }
    return null;
  }
}
