import { Save } from '../core/Save.js';
import { Events } from '../core/EventBus.js';

// Mew Coins and hearts.
export const Economy = {
  get coins() { return Save.data.coins; },
  add(n) {
    Save.data.coins += n;
    Save.write();
    Events.emit('coins:changed', Save.data.coins);
  },
  spend(n) {
    if (Save.data.coins < n) return false;
    Save.data.coins -= n;
    Save.write();
    Events.emit('coins:changed', Save.data.coins);
    return true;
  },
  addHearts(n) {
    Save.data.hearts += n;
    Save.write();
  },
};
