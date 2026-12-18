import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { Events } from '../core/EventBus.js';
import { petDef } from '../core/Assets.js';
import { toast } from '../ui/Toast.js';
import { setPetLooks } from '../entities/Critters.js';
import * as Care from './PetCare.js';

// every pet drawing everywhere asks here how big (and how golden) the pet is
setPetLooks(id => { const p = Save.data?.pets; return p?.care ? Care.look(p.care, id) : null; });

// Owning pets, choosing which one follows you, and their gentle helper perks.
export const Pets = {
  owned(id) { return Save.data.pets.owned.includes(id); },
  get active() { return Save.data.pets.active; },
  get perk() { return this.active ? petDef(this.active)?.perk : null; },

  give(id, { equip = true, quiet = false } = {}) {
    const p = Save.data.pets;
    Care.migrate(p);
    if (!p.owned.includes(id)) { p.owned.push(id); Care.rec(p.care, id); }   // a new pet starts as a baby 🍼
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
  // 🍼 feed, bath, play, brush → growing points (see PetCare.js)
  care(id, action) {
    const care = Care.migrate(Save.data.pets), r = Care.care(care, id, action);
    Save.write();
    this.announce(id, r);
    return r;
  },
  walked(dist) {
    const id = this.active; if (!id || !Save.data) return;
    const care = Care.migrate(Save.data.pets), r = Care.walk(care, id, dist);
    if (r.xp) { Save.write(); this.announce(id, r); }
  },
  announce(id, r) {
    const d = petDef(id);
    if (r.grew) { Audio.sfx('fanfare'); toast(`${r.grew.icon} ${d?.name || 'Your pet'} grew up! Now a ${r.grew.name.toLowerCase()}.`, 'gold'); }
    if (r.golden) { Audio.sfx('wish'); toast(`✨ ${d?.name || 'Your pet'} turned GOLDEN! Thank you for caring so well.`, 'gold'); }
  },

  pat(id) {
    const love = Save.data.pets.love;
    love[id] = (love[id] || 0) + 1;
    if (love[id] % 5 === 0) { Save.data.hearts++; toast(`${petDef(id)?.icon} ${petDef(id)?.name} loves you! +1 ❤️`, 'good'); }
    Save.write();
    Audio.sfx('pop');
  },
};
