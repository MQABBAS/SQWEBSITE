import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { Events } from '../core/EventBus.js';
import { petDef } from '../core/Assets.js';
import { toast } from '../ui/Toast.js';

// Owning pets, choosing which one follows you, and their gentle helper perks.
export const Pets = {
  owned(id) { return Save.data.pets.owned.includes(id); },
  get active() { return Save.data.pets.active; },
  get perk() { return this.active ? petDef(this.active)?.perk : null; },

  give(id, { equip = true, quiet = false } = {}) {
    const p = Save.data.pets;
    if (!p.owned.includes(id)) p.owned.push(id);
    if (equip) p.active = id;
    Save.write();
    const d = petDef(id);
    if (!quiet && d) { Audio.sfx('fanfare'); toast(`${d.icon} New pet: ${d.name}! It will follow you everywhere.`, 'gold'); }
    Events.emit('pet:changed', p.active);
  },

  setActive(id) {
    Save.data.pets.active = id;
    Save.write();
    Events.emit('pet:changed', id);
  },

  // Petting a pet makes it happy (and gives a kindness heart every 5 pats).
  pat(id) {
    const love = Save.data.pets.love;
    love[id] = (love[id] || 0) + 1;
    if (love[id] % 5 === 0) { Save.data.hearts++; toast(`${petDef(id)?.icon} ${petDef(id)?.name} loves you! +1 ❤️`, 'good'); }
    Save.write();
    Audio.sfx('pop');
  },
};
