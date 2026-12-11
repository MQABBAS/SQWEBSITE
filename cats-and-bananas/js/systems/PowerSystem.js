import { Save } from '../core/Save.js';
import { Data } from '../core/Assets.js';
import { Events } from '../core/EventBus.js';

// Gentle elemental powers: unlock, upgrade, cooldowns.
const cooldowns = {};

export const Powers = {
  ids: ['earth', 'wind', 'water', 'space'],
  level(id) { return Save.data.powers[id] || 0; },
  unlocked(id) { return this.level(id) > 0; },
  anyUnlocked() { return this.ids.some(id => this.unlocked(id)); },
  unlock(id) {
    if (!this.unlocked(id)) {
      Save.data.powers[id] = 1;
      Save.write();
      Events.emit('power:unlocked', id);
    }
  },
  upgradeCost(id) {
    const lvl = this.level(id);
    if (lvl < 1 || lvl >= 4) return null;
    return Data.shop.powerUpgradeCosts[lvl - 1];
  },
  upgrade(id) {
    Save.data.powers[id] = Math.min(4, this.level(id) + 1);
    Save.write();
  },
  cooldownLeft(id) { return Math.max(0, cooldowns[id] || 0); },
  ready(id) { return this.unlocked(id) && this.cooldownLeft(id) <= 0; },
  trigger(id) {
    const base = Data.powers[id].cooldown;
    cooldowns[id] = base * (1 - (this.level(id) - 1) * 0.15);
  },
  update(dt) { for (const k in cooldowns) cooldowns[k] -= dt; },
};
