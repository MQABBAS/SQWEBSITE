// 🖍️ Draw & Guess: the word packs and the rules. Pure (no DOM), so it can be tested in Node.
// Every word is hand-picked to be fun and kid-safe.

const E = s => s.split('|').map(x => { const [w, e, cat] = x.split(':'); return { w, e, cat }; });
const W = (cat, s) => s.split(',').map(w => ({ w: w.trim(), cat }));

export const PACKS = [
  { id: 'easy', name: 'Easy', icon: '🐣', words: E(
    'cat:🐱:Animal|dog:🐶:Animal|fish:🐟:Animal|bird:🐦:Animal|duck:🦆:Animal|cow:🐮:Animal|pig:🐷:Animal|frog:🐸:Animal|snail:🐌:Animal|bee:🐝:Animal|' +
    'butterfly:🦋:Animal|snake:🐍:Animal|turtle:🐢:Animal|rabbit:🐰:Animal|mouse:🐭:Animal|lion:🦁:Animal|elephant:🐘:Animal|giraffe:🦒:Animal|penguin:🐧:Animal|owl:🦉:Animal|' +
    'chicken:🐔:Animal|horse:🐴:Animal|whale:🐳:Animal|octopus:🐙:Animal|spider:🕷️:Animal|' +
    'banana:🍌:Food|apple:🍎:Food|pizza:🍕:Food|cake:🎂:Food|ice cream:🍦:Food|carrot:🥕:Food|egg:🥚:Food|cookie:🍪:Food|cherry:🍒:Food|grapes:🍇:Food|' +
    'watermelon:🍉:Food|bread:🍞:Food|cheese:🧀:Food|lollipop:🍭:Food|donut:🍩:Food|strawberry:🍓:Food|' +
    'sun:☀️:Nature|moon:🌙:Nature|star:⭐:Nature|cloud:☁️:Nature|rain:🌧️:Nature|rainbow:🌈:Nature|tree:🌳:Nature|flower:🌸:Nature|snowman:⛄:Nature|' +
    'mountain:⛰️:Nature|leaf:🍃:Nature|' +
    'house:🏠:Thing|car:🚗:Thing|bus:🚌:Thing|boat:⛵:Thing|plane:✈️:Thing|rocket:🚀:Thing|train:🚂:Thing|bike:🚲:Thing|ball:⚽:Thing|kite:🪁:Thing|' +
    'balloon:🎈:Thing|hat:🎩:Thing|shoe:👟:Thing|book:📖:Thing|clock:🕰️:Thing|key:🔑:Thing|umbrella:☂️:Thing|cup:☕:Thing|chair:🪑:Thing|bed:🛏️:Thing|' +
    'gift:🎁:Thing|crown:👑:Thing|glasses:👓:Thing|drum:🥁:Thing|guitar:🎸:Thing|robot:🤖:Thing|castle:🏰:Thing|sock:🧦:Thing|smile:😊:Thing') },
  { id: 'medium', name: 'Medium', icon: '😺', words: [
    ...W('Animal', 'kangaroo, dolphin, jellyfish, crab, monkey, panda, zebra, camel, parrot, peacock, bat, fox, hedgehog, squirrel, shark, flamingo, ladybug, caterpillar, dinosaur, unicorn'),
    ...W('Food', 'pancake, sandwich, popcorn, burger, spaghetti, cupcake, pineapple, mango, corn, noodles, sushi, toast, lemonade, milkshake, pretzel, coconut'),
    ...W('Place', 'beach, island, castle, farm, zoo, school, library, playground, desert, jungle, volcano, lighthouse, bridge, tent, igloo, garden'),
    ...W('Thing', 'backpack, scissors, ladder, candle, telescope, magnet, camera, trophy, treasure chest, paintbrush, sandcastle, swing, slide, toothbrush, pillow, lamp, piano, trumpet, compass, tractor, helicopter, submarine, skateboard, scooter, sled, rollercoaster, ferris wheel, hot air balloon, fire truck, windmill, mailbox, birthday cake'),
    ...W('Action', 'jumping, swimming, sleeping, dancing, singing, reading, climbing, running, flying, painting, fishing, cooking, skating, laughing, sneezing, yawning, waving, juggling, hiding, surfing'),
    ...W('Fun', 'superhero, pirate, astronaut, wizard, mermaid, dragon, alien, ghost costume, snow globe, bubble, fireworks, campfire, treasure map, magic wand, cartoon, puppet, rainbow cake'),
  ] },
  { id: 'hard', name: 'Hard', icon: '🔥', words: [
    ...W('Animal', 'chameleon, platypus, seahorse, walrus, sloth, armadillo, porcupine, stingray, koala, ostrich, beaver, mole, woodpecker, lobster, axolotl'),
    ...W('Place', 'waterfall, aquarium, space station, train station, museum, airport, treehouse, bakery, cinema, football stadium, swimming pool, laboratory, pyramid, rainforest'),
    ...W('Thing', 'microscope, hourglass, parachute, wheelbarrow, vacuum cleaner, traffic light, escalator, satellite, keyboard, headphones, calculator, thermometer, binoculars, lawn mower, solar panel, robot vacuum, washing machine, jigsaw puzzle, crossword, battery, chandelier, saxophone, accordion, harmonica, xylophone'),
    ...W('Action', 'brushing teeth, tying shoelaces, blowing bubbles, making a snowman, walking the dog, taking a selfie, hide and seek, doing homework, baking cookies, catching a fish, riding a horse, planting a tree, flying a kite, making a wish, high five'),
    ...W('Idea', 'gravity, echo, shadow, reflection, earthquake, tornado, eclipse, invisible, upside down, teamwork, birthday party, sleepover, homesick, daydream, traffic jam, rush hour, lost and found, time travel, black hole, northern lights, inside out, hiccups, tickle, surprise party, origami, cartwheel, sandstorm, constellation, avalanche, maze, piggy bank'),
  ] },
  { id: 'island', name: 'Banana Island', icon: '🍌', words: [
    ...W('Banana Island', 'banana, monkey, coconut, palm tree, treasure, pirate ship, parrot, volcano, sandcastle, seashell, crab, hammock, lighthouse, fountain, hot air balloon, golden banana, banana split, banana boat, fruit stand, watering can, sunflower, mushroom, starfruit, pumpkin, snowflake'),
    ...W('Our games', 'race car, doodle car, hill rally, block tower, bubble, kite race, trampoline, bouncy line, spikes, rooftop, moon buggy, robot, rainbow, unicorn, garden, seed shop, rain cloud, frozen fruit, flag, finish line, pet, wardrobe, top hat, pencil, trophy'),
  ] },
];
export const packById = id => PACKS.find(p => p.id === id) || PACKS[0];
export const defaultPack = mode => (mode === 'little' ? 'easy' : mode === 'pro' ? 'hard' : 'medium');

// a seeded random number generator (so tests are repeatable)
export function rng(seed = 1) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }

// n words from the pack that haven't come up yet this game (starts over if the pack runs out)
export function deal(packId, used, rand, n = 1) {
  const all = packById(packId).words;
  let pool = all.filter(x => !used.has(x.w));
  if (pool.length < n) { used.clear(); pool = all.slice(); }
  const out = [];
  while (out.length < n && pool.length) { const i = Math.floor(rand() * pool.length); out.push(pool[i]); pool.splice(i, 1); }
  return out;
}

// "ice cream" + revealed {0} → "i _ _   _ _ _ _ _"
export function blanks(word, revealed = new Set()) {
  return [...word].map((c, i) => (c === ' ' ? ' ' : /[a-z]/i.test(c) && !revealed.has(i) ? '_' : c)).join(' ');
}
// which letters get revealed as clues, in order (never spaces or punctuation)
export function revealOrder(word, rand) {
  const idx = [...word].map((c, i) => (/[a-z]/i.test(c) ? i : -1)).filter(i => i >= 0);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx;
}
// how many letters to show: one at half time, another at 15 s left (never more than a third of the word)
export function cluesAt(word, tLeft, tTotal, packId) {
  if (packId === 'easy') return 0;
  const letters = [...word].filter(c => /[a-z]/i.test(c)).length, max = Math.max(0, Math.floor(letters / 3));
  let n = 0;
  if (tLeft <= tTotal / 2) n++;
  if (tLeft <= 15) n++;
  return Math.min(n, max);
}

// points for a correct guess: guesser 2 (+1 if in the first half), artist 2
export function score(totals, artist, guesser, tLeft, tTotal) {
  const g = 2 + (tLeft > tTotal / 2 ? 1 : 0), a = 2;
  totals[guesser] += g; totals[artist] += a;
  return { guesser: g, artist: a };
}

// who draws when: everyone in order, `turns` times round
export function turnOrder(n, turns = 1) { const out = []; for (let t = 0; t < turns; t++) for (let i = 0; i < n; i++) out.push(i); return out; }

// final places: [{ i, pts, place }] sorted, ties share a place
export function podium(totals) {
  const order = totals.map((pts, i) => ({ i, pts })).sort((a, b) => b.pts - a.pts || a.i - b.i);
  let place = 0;
  order.forEach((o, k) => { if (k === 0 || o.pts < order[k - 1].pts) place = k + 1; o.place = place; });
  return order;
}
