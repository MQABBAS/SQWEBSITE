import { Save } from '../core/Save.js';
import { Data, cosmetic, petDef } from '../core/Assets.js';
import { Economy } from './EconomySystem.js';
import { Pets } from './PetSystem.js';

// The two-box reward after each level. The first box tapped is the one you get.
const cosBox = id => {
  const c = cosmetic(id);
  return { kind: 'cosmetic', id, icon: c.icon, name: c.name };
};
const petBox = id => {
  const p = petDef(id);
  return { kind: 'pet', id, icon: p.icon, name: p.name };
};
const coinBox = amount => ({ kind: 'coins', id: `coins${amount}`, amount, icon: '💰', name: `${amount} Mew Coins` });

export const RewardSystem = {
  boxes(level, replay) {
    const s = Save.data;
    if (replay) return shuffle([coinBox(100), coinBox(150)]);
    if (level === 1) return [cosBox('facePaint'), cosBox('heartStarStamps')];
    if (level === 2) {
      const missed = s.missedBoxLevel1 && !s.cosmetics.owned.includes(s.missedBoxLevel1);
      return [missed ? cosBox(s.missedBoxLevel1) : coinBox(300), coinBox(500)];
    }
    if (level === 3) return shuffle([Pets.owned('butterfly') ? coinBox(400) : petBox('butterfly'), s.cosmetics.owned.includes('shellNecklace') ? coinBox(350) : cosBox('shellNecklace')]);
    if (level === 4) return shuffle([s.cosmetics.owned.includes('starCape') ? coinBox(450) : cosBox('starCape'), coinBox(600)]);
    if (level === 5) return [cosBox('goldenCrown'), cosBox('rainbowAura')];
    if (level === 6) return shuffle([s.cosmetics.owned.includes('spaceHelmet') ? coinBox(500) : cosBox('spaceHelmet'), coinBox(700)]);
    if (level === 7) return shuffle([coinBox(800), Pets.owned('butterfly') ? coinBox(600) : petBox('butterfly')]);
    if (level === 8) return shuffle([coinBox(1000), coinBox(1200)]);
    if (level === 9) return shuffle([s.cosmetics.owned.includes('hardHat') ? coinBox(600) : cosBox('hardHat'), coinBox(700)]);
    if (level === 10) return shuffle([coinBox(800), coinBox(900)]);
    if (level === 11) return shuffle([Pets.owned('bug') ? coinBox(900) : petBox('bug'), coinBox(1000)]);
    if (level === 12) return shuffle([coinBox(1000), coinBox(1100)]);
    if (level === 13) return shuffle([coinBox(1500), coinBox(2000)]);
    if (level === 14) return shuffle([Pets.owned('puppy') ? coinBox(600) : petBox('puppy'), coinBox(700)]);
    const pool = Data.cosmetics.filter(c => c.price && !s.cosmetics.owned.includes(c.id));
    const pick = pool[Math.floor(Math.random() * pool.length)];
    return shuffle([pick ? cosBox(pick.id) : coinBox(400), coinBox(300 + level * 100)]);
  },

  grant(box, level, otherBox) {
    const s = Save.data;
    if (box.kind === 'coins') Economy.add(box.amount);
    else if (box.kind === 'pet') Pets.give(box.id, { quiet: true });
    else {
      if (!s.cosmetics.owned.includes(box.id)) s.cosmetics.owned.push(box.id);
      const slot = cosmetic(box.id).slot;
      s.cosmetics.equipped[slot] = box.id; // wear it straight away
    }
    if (level === 1 && otherBox?.kind === 'cosmetic') s.missedBoxLevel1 = otherBox.id;
    Save.write();
  },
};

function shuffle(a) { return Math.random() < 0.5 ? a : a.reverse(); }
