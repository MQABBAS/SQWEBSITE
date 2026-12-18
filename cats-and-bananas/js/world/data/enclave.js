// 🌴 Jasmine Hills: the new, posh, gated part of Lahore (a made-up name). It sits east of Shalimar
// Road behind a smart white wall with four guarded gates: wide palm boulevards, big villas with
// lawns and pools, tall glass towers, a lake with a boat club, the City Assembly Hall where the
// politicians meet, the Mayor's Residence, a fancy mall and a convention centre.
// Everyone is welcome to walk in (the guards just say hello): parks are for everybody.
// Pure data, merged into LAHORE by data/lahore.js.

export const ENCLAVE = { x: 5640, y: 900, w: 1780, h: 1640, t: 22, name: 'Jasmine Hills', gates: [
  { id: 'jw', name: 'Jasmine Hills Main Gate', side: 'w', at: 1960, w: 170 },
  { id: 'je', name: 'Jasmine Hills East Gate', side: 'e', at: 1960, w: 170 },
  { id: 'jn', name: 'Jasmine Hills North Gate', side: 'n', at: 6530, w: 170 },
  { id: 'js', name: 'Jasmine Hills South Gate', side: 's', at: 6530, w: 170 },
] };
export const JLAKE = { x: 6700, y: 1010, w: 560, h: 300 };

export const ENCLAVE_ROADS = [
  { id: 'blvd', name: 'Jasmine Boulevard', x1: 6530, y1: 820, x2: 6530, y2: 2620, w: 110 },
  { id: 'jave', name: 'Jasmine Avenue', x1: 7560, y1: 820, x2: 7560, y2: 2620, w: 90 },
];
// the three long roads now carry on east to Jasmine Avenue
export const ROAD_END = 7560;
export const ENCLAVE_LOOPS = [
  [[5480, 820], [6530, 820], [6530, 1960], [5480, 1960]],
  [[6530, 820], [7560, 820], [7560, 1960], [6530, 1960]],
  [[5480, 1960], [6530, 1960], [6530, 2620], [5480, 2620]],
  [[6530, 1960], [7560, 1960], [7560, 2620], [6530, 2620]],
];
export const ENCLAVE_CARS = [
  { id: 'j1', loop: 5, s: 300, speed: 105, kind: 'car', color: '#2E2A33', lane: 0 },
  { id: 'j2', loop: 6, s: 1500, speed: 110, kind: 'car', color: '#F4F4F4', lane: 1 },
  { id: 'j3', loop: 7, s: 900, speed: 95, kind: 'rickshaw', color: '#3FAE5A', lane: 0 },
  { id: 'j4', loop: 8, s: 2200, speed: 100, kind: 'car', color: '#C0392B', lane: 1 },
  { id: 'j5', loop: 6, s: 100, speed: 70, kind: 'bus', color: '#7A5CFF', lane: 0 },
];

export const ENCLAVE_PLACES = [
  { id: 'jgate', kind: 'look', name: 'Jasmine Hills gatehouse', icon: '🚧', cx: 5760, by: 1880, w: 60, h: 30, color: '#E9F3FF', sign: true },
  { id: 'assembly', kind: 'desk', name: 'City Assembly Hall', icon: '🏛️', cx: 6130, by: 1330, w: 420, h: 220, color: '#F4F1EA' },
  { id: 'mayorhouse', kind: 'desk', name: "Mayor's Residence", icon: '🏡', cx: 5930, by: 1810, w: 300, h: 170, color: '#FFF8EA' },
  { id: 'jboats', kind: 'game', game: 'boats', name: 'Jasmine Lake Boat Club', icon: '⛵', cx: 6980, by: 1400, w: 60, h: 30, color: '#5BC0FF', sign: true },
  { id: 'clubhouse', kind: 'look', name: 'Jasmine Club (pool and tennis)', icon: '🎾', cx: 7180, by: 1830, w: 280, h: 150, color: '#E9F3FF' },
  { id: 'jmall', kind: 'shop', name: 'Jasmine Mall', icon: '🛍️', cx: 6060, by: 2330, w: 440, h: 180, color: '#F4F4F4' },
  { id: 'convention', kind: 'look', name: 'Lahore Convention Centre', icon: '🎪', cx: 6880, by: 2280, w: 420, h: 180, color: '#BFE3FF' },
];

export const ENCLAVE_SPOTS = {
  jgate: { x: 5760, y: 2060, r: 80 },
  jlake: { x: 6980, y: 1460, r: 110 },
  jpark: { x: 6880, y: 2430, r: 110 },
  jassembly: { x: 6130, y: 1420, r: 120 },
  jmall: { x: 6060, y: 2400, r: 100 },
  jvillas: { x: 6200, y: 1580, r: 60 },
};

export const ENCLAVE_RIDES = [
  { id: 'jgate', name: 'Jasmine Hills (main gate)', icon: '🌴', x: 5780, y: 1960, ox: 5780, oy: 2050 },
  { id: 'assembly', name: 'City Assembly Hall', icon: '🏛️', x: 6530, y: 1380, ox: 6450, oy: 1380 },
  { id: 'mayorhouse', name: "Mayor's Residence", icon: '🏡', x: 5930, y: 1960, ox: 5930, oy: 1890 },
  { id: 'jmall', name: 'Jasmine Mall', icon: '🛍️', x: 6060, y: 2620, ox: 6060, oy: 2560 },
  { id: 'convention', name: 'Convention Centre', icon: '🎪', x: 6880, y: 1960, ox: 6880, oy: 2030 },
];

// 🏡 hand-placed plots: [cx, by, w, h, kind] (villas with lawns, glass towers by the convention centre)
export const ENCLAVE_PLOTS = [
  [5760, 1090, 130, 96, 'villa'], [5760, 1290, 130, 92, 'villa'], [5760, 1480, 130, 96, 'villa'],
  [6360, 1500, 140, 96, 'villa'], [6370, 1730, 140, 100, 'villa'], [6205, 1740, 140, 96, 'villa'],
  [6720, 1480, 150, 98, 'villa'], [6720, 1680, 150, 100, 'villa'], [6715, 1860, 150, 96, 'villa'],
  [7260, 1560, 150, 100, 'villa'], [6920, 1720, 150, 96, 'villa'],
  [5760, 2470, 140, 96, 'villa'], [6330, 2470, 130, 96, 'villa'], [6380, 2230, 128, 96, 'villa'],
  [6700, 2480, 140, 96, 'villa'],
  [7190, 2220, 106, 140, 'tower'], [7310, 2220, 106, 140, 'tower'], [7190, 2420, 106, 136, 'tower'], [7310, 2420, 106, 150, 'tower'],
];

// 👔 the politicians, officials and posh neighbours (all made up)
const P = (skin, top, hair, trousers, extra = {}) => ({ type: 'person', colors: { main: top, second: hair, third: trousers }, look: { skin, hair: 'short', headwear: 'none', glasses: false, size: 'grown', outfit: 'kameez', ...extra } });
export const ENCLAVE_PEOPLE = [
  { id: 'mango', name: 'Councillor Mango', face: '🥭', homeKind: 'villa', look: P('#E0AC69', '#FF8A3D', '#2E2A33', '#FFD84D', { headwear: 'topi', beard: '#2E2A33', waistcoat: '#7A4E2D' }),
    voice: { pitch: 0.9, speed: 1.15, flavour: 'bubbly' }, day: [[0, 'home'], [9, 'jassembly'], [13, 'jmall'], [15, 'jassembly'], [19, 'home']] },
  { id: 'rubina', name: 'Councillor Rubina', face: '📊', homeKind: 'villa', look: P('#C68642', '#2B5FAF', '#2E2A33', '#2B5FAF', { dupatta: '#FFFFFF', hair: 'bun', glasses: true }),
    voice: { pitch: 1.1, speed: 1.05, flavour: 'soft' }, day: [[0, 'home'], [8, 'jassembly'], [17, 'jpark'], [19, 'home']] },
  { id: 'qadir', name: 'Minister Qadir', face: '🎩', homeKind: 'villa', look: P('#A86B3C', '#F4F4F4', '#DDDDDD', '#F4F4F4', { waistcoat: '#23242B', beard: '#DDDDDD', glasses: true }),
    voice: { pitch: 0.75, speed: 0.9, flavour: 'deep' }, day: [[0, 'home'], [10, 'jassembly'], [14, 'convention'], [18, 'home']] },
  { id: 'jamal', name: 'Seth Jamal (builder)', face: '🏗️', homeKind: 'tower', look: P('#E0AC69', '#5A5A66', '#2E2A33', '#5A5A66', { waistcoat: '#C9A227', hair: 'short' }),
    voice: { pitch: 0.85, speed: 1.2, flavour: 'deep' }, day: [[0, 'home'], [9, 'jmall'], [12, 'convention'], [16, 'jvillas'], [20, 'home']] },
  { id: 'zoya', name: 'Zoya (residents’ club)', face: '🌸', homeKind: 'villa', look: P('#F1C27D', '#FF8FB1', '#3B2F2F', '#FF8FB1', { dupatta: '#FFFFFF', hair: 'long', glasses: true }),
    voice: { pitch: 1.25, speed: 1.15, flavour: 'bubbly' }, day: [[0, 'home'], [9, 'jpark'], [12, 'clubhouse'], [16, 'jlake'], [19, 'home']] },
  { id: 'sultan', name: 'Guard Sultan', face: '💂', homeKind: 'villa', look: { type: 'person', colors: { main: '#3D5A3D', second: '#2E2A33', third: '#2E3A2E' }, look: { skin: '#8D5524', hair: 'short', headwear: 'cap', hijabColor: '#3D5A3D', size: 'grown', beard: '#2E2A33' } },
    voice: { pitch: 0.8, speed: 0.95, flavour: 'deep' }, day: [[0, 'jgate']] },
  { id: 'imran', name: 'Engineer Imran', face: '👷', homeKind: 'villa', look: P('#8D5524', '#FFB35A', '#2E2A33', '#2B3A55', { headwear: 'cap', hijabColor: '#FFD84D', outfit: 'tee' }),
    voice: { pitch: 0.95, speed: 1.1, flavour: 'deep' }, day: [[0, 'home'], [8, 'jlake'], [12, 'jgate'], [15, 'jvillas'], [19, 'home']] },
  { id: 'nadia', name: 'Dr Nadia', face: '🩺', homeKind: 'tower', look: P('#C68642', '#FFFFFF', '#2E2A33', '#5BC0FF', { headwear: 'hijab', hijabColor: '#5BC0FF', glasses: true }),
    voice: { pitch: 1.15, speed: 1.0, flavour: 'soft' }, day: [[0, 'home'], [8, 'jpark'], [10, 'convention'], [18, 'home']] },
  { id: 'bushra', name: 'Principal Bushra', face: '🏫', homeKind: 'villa', look: P('#A86B3C', '#7A5CFF', '#2E2A33', '#7A5CFF', { dupatta: '#FFD84D', hair: 'bun' }),
    voice: { pitch: 1.05, speed: 0.95, flavour: 'soft' }, day: [[0, 'home'], [8, 'jpark'], [14, 'jmall'], [18, 'home']] },
];

export const ENCLAVE_TALKS = {
  mango: { start: 'a', nodes: { a: { text: 'Ah, the Mayor! I’m keeping an eye on you. If you do a good job, I’ll clap. If not… I’ll tell Banana News! Hmph. (He smiles a little.)', end: true } } },
  rubina: { start: 'a', nodes: { a: { text: 'Every rupee of the city budget has a job to do, Mayor. Bring me a good plan and I’ll vote yes!', end: true } } },
  qadir: { start: 'a', nodes: { a: { text: 'Big projects need big money. Show me the city is happy, Mayor, and I’ll find the funds.', end: true } } },
  jamal: { start: 'a', nodes: { a: { text: 'Towers! Malls! Shiny glass everywhere! What do you say, Mayor? Shall we build on that lovely green park? …No? Hmm.', end: true } } },
  zoya: { start: 'a', nodes: { a: { text: 'Welcome to Jasmine Hills! The roses are lovely, but the parks should be for every child in Lahore, not just us.', end: true } } },
  sultan: { start: 'a', nodes: { a: { text: 'Assalam-o-Alaikum! Welcome to Jasmine Hills. Everyone may visit: please walk on the paths and enjoy the gardens. 💂', end: true, learn: 'assalam' } } },
  imran: { start: 'a', nodes: { a: { text: 'Pipes, wires, pumps and lights: if something stops working in this city, I’m the one with the spanner! 🔧', end: true } } },
  nadia: { start: 'a', nodes: { a: { text: 'Drink lots of water in the summer, and wear a hat! Doctor’s orders. 🩺', end: true } } },
  bushra: { start: 'a', nodes: { a: { text: 'A city is only as good as its schools, Mayor. My students have SO many ideas for you!', end: true } } },
};
