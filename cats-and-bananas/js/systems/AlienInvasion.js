import { FAST } from '../config.js';
import { Save } from '../core/Save.js';

const FORCED = new URLSearchParams(location.search).has('alien');

// Decides when the 👽 alien invades. The first time you reach Level 2 the game secretly
// picks Level 2 or Level 3 for the attack. After you've beaten Zorgax he sometimes
// comes back (30%) for a rematch when you replay those levels.
export const AlienInvasion = {
  forced: FORCED,

  // seconds until the invasion in this level visit, or null for no invasion
  plan(levelNum) {
    const s = Save.data;
    if (levelNum !== 2 && levelNum !== 3) return null;
    if (FORCED) return 1.5;
    if (!s.settings.aliens) return null;
    const A = s.alien;
    if (!A.level) {
      // older saves that already finished Level 2 get the alien in Level 3
      A.level = s.levelsDone.includes(2) && !s.levelsDone.includes(3) ? 3 : (Math.random() < 0.5 ? 2 : 3);
      Save.write();
    }
    const go = A.beaten ? Math.random() < 0.3 : levelNum >= A.level;
    if (!go) return null;
    return FAST ? 3 : 35 + Math.random() * 45;
  },

  markBeaten(knockouts = 0) {
    const A = Save.data.alien;
    A.beaten = true;
    A.wins = (A.wins || 0) + 1;
    if (A.best == null || knockouts < A.best) A.best = knockouts;
    Save.write();
  },
};
