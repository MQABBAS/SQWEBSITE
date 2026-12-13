import { Input } from '../core/Input.js';
import { Events } from '../core/EventBus.js';
import { Save } from '../core/Save.js';
import { Platform } from '../platform/Platform.js';

// Connects the on-screen buttons to Input.
// The D-pad tracks every finger, so you can slide your thumb between arrows,
// and press SPRINT/EAT/DRINK with the other hand at the same time.
export function bindTouchControls() {
  const vibrate = () => { if (Save.data.settings.vibration) Platform.haptic('light'); };

  const dp = document.getElementById('dpad');
  const active = new Map();
  const dirAt = (x, y) => document.elementFromPoint(x, y)?.closest?.('#dpad button')?.dataset.dir || null;
  const refresh = () => {
    const set = new Set(active.values());
    for (const k of ['up', 'down', 'left', 'right']) {
      const on = set.has(k);
      if (on && !Input.dir[k] && k === 'up') Input.pressed.add('jump');
      Input.dir[k] = on;
      dp.querySelector(`[data-dir=${k}]`).classList.toggle('down-state', on);
    }
  };
  dp.addEventListener('pointerdown', e => {
    e.preventDefault();
    dp.setPointerCapture?.(e.pointerId);
    active.set(e.pointerId, dirAt(e.clientX, e.clientY));
    refresh(); vibrate();
  });
  dp.addEventListener('pointermove', e => {
    if (!active.has(e.pointerId)) return;
    const d = dirAt(e.clientX, e.clientY);
    if (d !== active.get(e.pointerId)) { active.set(e.pointerId, d); refresh(); if (d) vibrate(); }
  });
  const end = e => { active.delete(e.pointerId); refresh(); };
  dp.addEventListener('pointerup', end);
  dp.addEventListener('pointercancel', end);
  dp.addEventListener('contextmenu', e => e.preventDefault());
  Events.on('input:released', () => {
    active.clear();
    dp.querySelectorAll('.down-state').forEach(b => b.classList.remove('down-state'));
  });

  const tap = (id, action) => {
    const b = document.getElementById(id);
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      Input.pressed.add(action);
      b.classList.add('down-state'); vibrate();
      setTimeout(() => b.classList.remove('down-state'), 130);
    });
    b.addEventListener('contextmenu', e => e.preventDefault());
  };
  tap('btn-eat', 'eat');
  tap('btn-drink', 'drink');
  tap('btn-power', 'power');
  tap('btn-pause', 'pause');
  tap('shop-tab', 'shop');
  tap('unicorn-tab', 'unicorn');

  const sp = document.getElementById('btn-sprint');
  sp.addEventListener('pointerdown', e => { e.preventDefault(); Input.setSprint(!Input.sprint); vibrate(); });
  sp.addEventListener('contextmenu', e => e.preventDefault());
  Events.on('sprint:changed', v => sp.classList.toggle('active', v));
}
