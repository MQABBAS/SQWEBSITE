// 🗺️ The big My Build World map (320 blocks wide). Left to right:
//   🏡 Meadow home base (0–89, the same as the old, smaller world so old saves fit right in)
//   🌲 Whispery Woods (90–150) · ⛏️ Pebble Hills & Mine (153–215) · 🏖️ Sunny Lake (217–266)
//   🍌 Old Banana Temple (268–318)
// Columns are 40 px wide; rows count up from the ground (row 0 sits on the grass).
export const BUILD_COLS = 320;
export const OLD_COLS = 90;                       // the size of the world before it grew

const forestTrees = [[95, 4], [100, 3], [106, 5], [111, 4], [117, 3], [123, 5], [129, 4], [135, 3], [141, 5], [147, 4]];

export const WORLD = {
  id: 0, name: 'My Build World', world: 'block', theme: 'meadow', music: 'builders', sandbox: true,
  worldWidth: BUILD_COLS * 40, playerStart: 260, jumpHeight: 60, companion: true,
  startNeeds: { hunger: 100, thirst: 100 },
  terrain: [
    // 🏡 meadow (unchanged)
    { from: 60, to: 76, h: 1, top: 'grass', fill: 'dirt' }, { from: 64, to: 72, h: 2, top: 'grass', fill: 'dirt' },
    // 🌲 a little mossy bump in the woods
    { from: 131, to: 134, h: 1, top: 'grass', fill: 'dirt' },
    // ⛏️ the hills: one-block steps, so you (and the zombies…) can walk up
    { from: 156, to: 214, h: 1, top: 'grass', fill: 'dirt' }, { from: 158, to: 212, h: 2, top: 'grass', fill: 'dirt' },
    { from: 160, to: 210, h: 3, top: 'grass', fill: 'stone' }, { from: 163, to: 207, h: 4, top: 'grass', fill: 'stone' },
    { from: 166, to: 204, h: 5, top: 'grass', fill: 'stone' }, { from: 169, to: 201, h: 6, top: 'grass', fill: 'stone' },
    { from: 172, to: 198, h: 7, top: 'grass', fill: 'stone' },
    // 🏖️ sandy beaches either side of the lake
    { from: 219, to: 229, h: 1, top: 'sand', fill: 'sand' }, { from: 248, to: 259, h: 1, top: 'sand', fill: 'sand' },
  ],
  trees: [
    { col: 3, h: 3 }, { col: 30, h: 4 }, { col: 82, h: 3 },
    ...forestTrees.map(([col, h]) => ({ col, h, trunk: true })),
    { col: 224, h: 4, trunk: true, base: 1 }, { col: 254, h: 4, trunk: true, base: 1 },
  ],
  art: [
    // ⛏️ the mine: a tunnel right through the hill, with ore in the walls
    { col: 156, row: 1, lines: ['_____________________________________________', '_____________________________________________'] },
    { col: 166, row: 2, lines: ['....C...N.......N...C.....N.......N'] },
    { col: 180, row: 3, lines: ['C.........N'] },
    { col: 205, row: 3, lines: ['N'] },
    // 🍌 the Old Banana Temple: walk up the steps to the treasure
    { col: 280, row: 7, lines: [
      '.......N.....N.......',
      '......TTTTTTTTT......',
      '.....TTTTxTTTTTT.....',
      '....TTTTTTTTTxTTT....',
      '...TTTxTTTTTTTTTTT...',
      '..TTTTTTTTTTTTTTTTT..',
      '.TTTTTTTTTTTTTTTxTTT.',
      'TTTTTTTTTTTTTTTTTTTTT',
    ] },
    // the old crumbly tower next to it
    { col: 304, row: 6, lines: ['x.x', 'ccc', 'c.c', 'cxc', 'c.c', 'xcc', 'c.x'] },
  ],
  blueprints: [
    { id: 'starter', name: 'Starter House', icon: '🏠', col: 16, row: 3, lines: ['..rrr..', 'rrrrrrr', 'D.....W', 'D..B..p'] },
  ],
  objects: [
    // 🏡 meadow
    { type: 'sign', x: 120, text: 'My Build World\nBuild, explore, stay safe! 🧱' },
    { type: 'workbench', x: 420 },
    { type: 'well', x: 560, drink: true },
    { type: 'sheep', x: 1500, wool: 'woolPink' }, { type: 'sheep', x: 1700, wool: 'woolBlue' },
    { type: 'sign', x: 3520, text: '🌲 Whispery Woods →' },
    // 🌲 woods
    { type: 'coin', x: 3900, row: 0 }, { type: 'banana', x: 4300, row: 0 }, { type: 'coin', x: 4700, row: 0 },
    { type: 'chest', id: 'forest', x: 5300, row: 1 },
    { type: 'coin', x: 5700, row: 0 },
    { type: 'sign', x: 6100, text: '⛏️ Pebble Hills & Mine →' },
    // ⛏️ hills and mine
    { type: 'chest', id: 'mine', x: 7940, row: 0 },
    { type: 'coin', x: 6900, row: 0 }, { type: 'coin', x: 7300, row: 0 }, { type: 'banana', x: 7100, row: 7 },
    { type: 'sign', x: 8700, text: '🏖️ Sunny Lake →' },
    // 🏖️ lake
    { type: 'lake', x: 9560, w: 720, row: 0, drink: true, drinkR: 380 },
    { type: 'banana', x: 8900, row: 1 }, { type: 'coin', x: 10200, row: 1 },
    { type: 'sign', x: 10660, text: '🍌 Old Banana Temple →' },
    // 🍌 temple
    { type: 'chest', id: 'temple', x: 11620, row: 7 },
    { type: 'coin', x: 12300, row: 0 },
    { type: 'sign', x: 12660, text: '🌍 The edge of the world!\n(for now…)' },
  ],
  tasks: [{ id: 'free', type: 'free', text: '🧱 Build, explore, and stay safe at night!' }],
};

// where the areas are (for the little "you are in…" name)
export const AREAS = [
  { to: 3560, name: '🏡 Meadow' }, { to: 6120, name: '🌲 Whispery Woods' }, { to: 8700, name: '⛏️ Pebble Hills' },
  { to: 10660, name: '🏖️ Sunny Lake' }, { to: Infinity, name: '🍌 Banana Temple' },
];
export const areaAt = x => AREAS.find(a => x < a.to).name;
