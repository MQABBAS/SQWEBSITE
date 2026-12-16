// 🗺️ Every walkable map: Banana Island town and the World Tour cities. Each map brings its
// layout, people, talks, quests, music and art. The same WorldScene, sim and quest engine run
// them all, so adding a city is mostly data plus drawings.
import { TOWN, PEOPLE, TALKS, QUESTS, QUEST_TALKS } from './data/banana.js';
import { LAHORE, PEOPLE_LHR, TALKS_LHR, QUESTS_LHR, QUEST_TALKS_LHR, GIVERS_LHR } from './data/lahore.js';
import { buildTown } from './gen/Town.js';
import { buildCity } from './gen/City.js';

export const MAPS = {
  banana: { id: 'banana', name: 'Banana Island', icon: '🏝️', T: TOWN, people: PEOPLE, talks: TALKS, givers: {}, build: buildTown, song: 'town', art: 'banana', startClock: 9 * 60,
    questItems: { kitten: 'welcome:3', wrench: 'wrench:0' } },
  lahore: { id: 'lahore', name: 'Lahore', icon: '🕌', flag: '🇵🇰', T: LAHORE, people: PEOPLE_LHR, talks: TALKS_LHR, givers: GIVERS_LHR, build: buildCity, song: 'lahore', art: 'lahore', lang: 'ur', city: true, startClock: 10 * 60,
    questItems: { lahore: 'lahore:5', bangle: 'bangle:0' } },
};
export const ALL_QUESTS = { ...QUESTS, ...QUESTS_LHR };
export const ALL_QUEST_TALKS = { ...QUEST_TALKS, ...QUEST_TALKS_LHR };
// which map a quest belongs to (for the guide arrow)
export const questMap = id => (id in QUESTS_LHR ? 'lahore' : 'banana');

const built = {};
export function getMap(id) {
  const M = MAPS[id] || MAPS.banana;
  built[M.id] ||= M.build(M.T);
  return { M, town: built[M.id] };
}
