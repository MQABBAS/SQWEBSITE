// 🇵🇰 Lahore: the hand-made part of the city (landmarks, shops, people, talks and quests).
// The seeded city builder (js/world/gen/City.js) fills in the rest: old-city havelis and lanes,
// bazaar stalls, trees, lamps and the road grid. Pure data: loads the same in Node and the browser.
// Culture care: the mosque is visited quietly from outside, no real brands, no real teams,
// cotton-string kites only, and everyone is shown kindly.

export const LAHORE = {
  id: 'lahore',
  seed: 'lahore-1',
  shape: 'rect',
  W: 6656, H: 3072, cell: 32, chunk: 512,          // L1.5: the city grew east (Shalimar, the Zoo, Liberty)
  home: 'hotel',                     // where you start when you've never been here
  river: { y: 250 },                 // the Ravi runs along the top edge
  // 🧱 the old Walled City: a wall all round with three gates you walk through
  walled: { x: 480, y: 900, w: 1400, h: 980, t: 36, gates: [
    { id: 'delhi', name: 'Delhi Gate', side: 'e', at: 1360, w: 130 },
    { id: 'lahori', name: 'Lahori Gate', side: 's', at: 920, w: 130 },
    { id: 'roshnai', name: 'Roshnai Gate', side: 'n', at: 1210, w: 130 },
  ] },
  park: { x: 2820, y: 880, w: 960, h: 1020 },        // 🌳 Iqbal Park, round the Minar
  bazaar: { x: 2040, y: 900, w: 660, h: 980 },       // 🛍️ Anarkali Bazaar
  // 🌸 Shalimar Gardens: three terraces with a long water channel, fountains and peacocks
  shalimar: { x: 4060, y: 900, w: 1300, h: 960, gate: 4710 },
  // 🌊 the canal beside Canal Road (cross it on the roads: they are bridges)
  canal: { x: 3902, w: 44, y1: 870, y2: 2570 },
  zoo: { x: 4060, y: 2050, w: 520, h: 520 },          // 🦒 Lahore Zoo
  goldenBananas: 100,                                 // 🍌 hidden all over the city
  // 🛣️ roads: straight pieces. Rickshaws, buses and cars drive on them.
  roads: [
    { id: 'fort', name: 'Fort Road', x1: 300, y1: 820, x2: 5480, y2: 820, w: 90 },
    { id: 'mall', name: 'Mall Road', x1: 300, y1: 1960, x2: 5480, y2: 1960, w: 110 },
    { id: 'south', name: 'Airport Road', x1: 300, y1: 2620, x2: 5480, y2: 2620, w: 90 },
    { id: 'west', name: 'Circular Road', x1: 360, y1: 820, x2: 360, y2: 2620, w: 90 },
    { id: 'lower', name: 'Lower Mall', x1: 1980, y1: 820, x2: 1980, y2: 2620, w: 90 },
    { id: 'park', name: 'Park Road', x1: 2760, y1: 820, x2: 2760, y2: 2620, w: 90 },
    { id: 'east', name: 'Canal Road', x1: 3840, y1: 820, x2: 3840, y2: 2620, w: 90 },
    { id: 'gt', name: 'Shalimar Road', x1: 5480, y1: 820, x2: 5480, y2: 2620, w: 90 },
    { id: 'dha-east', name: 'Garden Heights Avenue', x1: 5480, y1: 1960, x2: 6500, y2: 1960, w: 90 },
    { id: 'dha-north', name: 'Garden Heights North', x1: 6100, y1: 820, x2: 6100, y2: 1960, w: 90 },
    { id: 'dha-south', name: 'Garden Heights South', x1: 6100, y1: 1960, x2: 6100, y2: 2620, w: 90 },
  ],
  // the loops the traffic drives round (corners of the road grid)
  loops: [
    [[360, 820], [3840, 820], [3840, 1960], [360, 1960]],
    [[1980, 1960], [3840, 1960], [3840, 2620], [1980, 2620]],
    [[360, 1960], [1980, 1960], [1980, 2620], [360, 2620]],
    [[3840, 820], [5480, 820], [5480, 1960], [3840, 1960]],
    [[3840, 1960], [5480, 1960], [5480, 2620], [3840, 2620]],
    [[5480, 820], [6100, 820], [6100, 1960], [5480, 1960]],
    [[5480, 1960], [6100, 1960], [6100, 2620], [5480, 2620]],
  ],
  // every place you can walk into. cx = middle, by = the ground line in front.
  // kind: room (a side-view inside), game (a minigame), look (visit outside, quietly),
  // food (Food Street: eat and drink), shop (a stall panel), airport (fly home), stand (rickshaws)
  places: [
    { id: 'airport', kind: 'room', room: 'lhe', name: 'Lahore Airport', icon: '✈️', cx: 2048, by: 2930, w: 560, h: 210, tall: 280, color: '#E9F3FF' },
    { id: 'stand', kind: 'stand', name: 'Rickshaw stand', icon: '🛺', cx: 2380, by: 2760, w: 60, h: 30, color: '#3FAE5A', sign: true },
    { id: 'hotel', kind: 'room', room: 'hotel', name: 'Mall Road Hotel', icon: '🏨', cx: 2420, by: 1880, w: 250, h: 160, color: '#F6E2C0' },
    { id: 'museum', kind: 'game', game: 'museum', name: 'Lahore Museum', icon: '🏛️', cx: 3180, by: 2280, w: 300, h: 150, color: '#E9B6A0' },
    // ✨ L1.5: the east of the city
    { id: 'shalimar', kind: 'game', game: 'fountains', name: 'Shalimar Gardens', icon: '🌸', cx: 4710, by: 1900, w: 260, h: 130, color: '#C9573E' },
    { id: 'zoo', kind: 'game', game: 'zoo', name: 'Lahore Zoo', icon: '🦒', cx: 4320, by: 2300, w: 280, h: 130, color: '#8ED66B' },
    { id: 'stadium', kind: 'game', game: 'cricket', name: 'Cricket Stadium', icon: '🏟️', cx: 4790, by: 2540, w: 440, h: 170, color: '#E9F3FF' },
    { id: 'liberty', kind: 'game', game: 'bargain', name: 'Liberty Market', icon: '🛍️', cx: 5200, by: 2300, w: 300, h: 120, color: '#FFB35A' },
    { id: 'canal', kind: 'game', game: 'boats', name: 'Paper-Boat Races', icon: '⛵', cx: 4000, by: 1560, w: 60, h: 30, color: '#5BC0FF', sign: true },
    { id: 'tonga', kind: 'game', game: 'tonga', name: 'Tonga Rides', icon: '🐴', cx: 1790, by: 1290, w: 60, h: 30, color: '#C9A46A', sign: true },
    // 🚇 the Orange Line: ride inside the train between stations
    { id: 'm_anarkali', kind: 'metro', name: 'Anarkali Station', icon: '🚇', cx: 2180, by: 2180, w: 150, h: 90, color: '#FF8A3D' },
    { id: 'm_minar', kind: 'metro', name: 'Minar Station', icon: '🚇', cx: 3560, by: 2180, w: 150, h: 90, color: '#FF8A3D' },
    { id: 'm_shalimar', kind: 'metro', name: 'Shalimar Station', icon: '🚇', cx: 5260, by: 1720, w: 150, h: 90, color: '#FF8A3D' },
    { id: 'm_airport', kind: 'metro', name: 'Airport Station', icon: '🚇', cx: 1560, by: 2560, w: 150, h: 90, color: '#FF8A3D' },
    { id: 'dhaba', kind: 'room', room: 'dhaba', name: "Chacha Akram's Chai Dhaba", icon: '☕', cx: 1330, by: 1290, w: 180, h: 100, color: '#FFB35A' },
    { id: 'sweets', kind: 'room', room: 'sweets', name: 'Jalebi Sweet House', icon: '🍯', cx: 900, by: 1700, w: 180, h: 100, color: '#FF8FB1' },
    { id: 'kites', kind: 'room', room: 'kites', name: "Bilal's Kite Shop", icon: '🪁', cx: 1600, by: 1640, w: 170, h: 100, color: '#7FE3D3' },
    { id: 'ayesha', kind: 'room', room: 'ayeshaHome', name: "Ayesha's Home", icon: '🏡', cx: 760, by: 1230, w: 210, h: 150, color: '#E9D5AE', locked: 'lahore' },
    { id: 'truckart', kind: 'game', game: 'truckart', name: "Sana's Truck-Art Workshop", icon: '🎨', cx: 2560, by: 1330, w: 210, h: 110, color: '#FFD84D' },
    { id: 'bangles', kind: 'shop', shop: 'bangles', name: 'Anarkali Bangle Stall', icon: '💍', cx: 2200, by: 1680, w: 170, h: 90, color: '#C9A7FF' },
    { id: 'food', kind: 'food', name: 'Food Street', icon: '🍢', cx: 1400, by: 740, w: 380, h: 110, color: '#FF6B6B' },
    { id: 'badshahi', kind: 'look', name: 'Badshahi Mosque', icon: '🕌', cx: 770, by: 700, w: 600, h: 260, color: '#C9573E', quiet: true },
    { id: 'fort', kind: 'look', name: 'Lahore Fort', icon: '🏰', cx: 2300, by: 700, w: 780, h: 230, color: '#B5654A' },
    { id: 'minar', kind: 'look', name: 'Minar-e-Pakistan', icon: '🗼', cx: 3300, by: 1300, w: 220, h: 90, color: '#F4F4F4', tall: 380 },
    { id: 'kitefield', kind: 'game', game: 'kite', name: 'Kite Field', icon: '🪁', cx: 3560, by: 1640, w: 60, h: 30, color: '#FFE08A', sign: true },
    { id: 'cricket', kind: 'game', game: 'cricket', name: 'Park Cricket Ground', icon: '🏏', cx: 3050, by: 1760, w: 60, h: 30, color: '#8ED66B', sign: true },
    // ✨ L1.5 part 2: make your own, and animals
    { id: 'tailor', kind: 'room', room: 'tailor', name: 'Master Saleem, Tailor', icon: '🧵', cx: 2470, by: 1700, w: 170, h: 100, color: '#B79CFF' },
    { id: 'seeds', kind: 'pigeons', name: 'Feed the pigeons', icon: '🕊️', cx: 1380, by: 1520, w: 60, h: 30, color: '#E8D3B0', sign: true },
    { id: 'parrot', kind: 'parrot', name: 'Mithu the fortune parrot', icon: '🦜', cx: 1960, by: 1720, w: 60, h: 30, color: '#3FAE5A', sign: true },
    { id: 'kabaddi', kind: 'game', game: 'kabaddi', name: 'Kabaddi circle', icon: '🤼', cx: 3320, by: 1860, w: 60, h: 30, color: '#E6C48E', sign: true },
    { id: 'kitecup', kind: 'game', game: 'kite', data: { cup: true }, name: 'Park Kite Cup', icon: '🏆', cx: 3700, by: 1450, w: 60, h: 30, color: '#FFD84D', sign: true },
    { id: 'polo', kind: 'game', game: 'polo', name: 'Polo ground', icon: '🐎', cx: 4620, by: 2000, w: 60, h: 30, color: '#8ED66B', sign: true },
    { id: 'gilli', kind: 'game', game: 'gilli', name: 'Gilli-danda lane', icon: '🥢', cx: 1100, by: 1560, w: 60, h: 30, color: '#D9A066', sign: true },
    { id: 'fortgate', kind: 'game', game: 'lantern', name: 'A small door in the Fort wall', icon: '🏮', cx: 2760, by: 760, w: 60, h: 30, color: '#FF8A3D', sign: true },
    { id: 'secretroof', kind: 'secret', room: 'secretRoof', name: 'A ladder up a haveli', icon: '🪜', cx: 1050, by: 1050, w: 60, h: 30, color: '#7FB6E8', sign: true },
    { id: 'funpark', kind: 'game', game: 'funpark', name: 'Fun park', icon: '🎡', cx: 3000, by: 2250, w: 60, h: 30, color: '#FF8FB1', sign: true },
    { id: 'hockey', kind: 'game', game: 'hockey', name: 'Hockey stadium', icon: '🏑', cx: 4980, by: 2760, w: 60, h: 30, color: '#3FAE5A', sign: true },
    { id: 'flowers', kind: 'game', game: 'garland', name: 'Flower market', icon: '🌺', cx: 2560, by: 1560, w: 60, h: 30, color: '#FF9F1C', sign: true },
    { id: 'school', kind: 'game', game: 'school', name: 'Ayesha’s school', icon: '🏫', cx: 600, by: 1520, w: 60, h: 30, color: '#BFE3FF', sign: true, locked: 'lahore' },
    { id: 'talent', kind: 'game', game: 'talent', name: 'Community hall (talent night)', icon: '🎤', cx: 2700, by: 1980, w: 60, h: 30, color: '#B57BFF', sign: true },
    { id: 'funrun', kind: 'game', game: 'funrun', data: { funrun: true }, name: 'Lahore Fun Run start', icon: '🏃', cx: 3420, by: 2050, w: 60, h: 30, color: '#FFD84D', sign: true },
    { id: 'books', kind: 'books', name: 'The old book bazaar', icon: '📚', cx: 2250, by: 1950, w: 60, h: 30, color: '#C9A27A', sign: true },
    { id: 'sheesh', kind: 'game', game: 'mirrors', name: 'Sheesh Mahal (mirror palace)', icon: '✨', cx: 1980, by: 780, w: 60, h: 30, color: '#BFE3FF', sign: true },
    { id: 'elephant', kind: 'story', story: 'elephant', name: 'The Elephant Steps', icon: '🐘', cx: 2450, by: 790, w: 60, h: 30, color: '#E3B27A', sign: true },
    { id: 'lightshow', kind: 'story', story: 'lightshow', name: 'Fort light show (evenings)', icon: '💡', cx: 2150, by: 800, w: 60, h: 30, color: '#7A5CFF', sign: true },
    { id: 'raja', kind: 'raja', name: 'Raja the old peacock', icon: '🦚', cx: 4500, by: 1640, w: 60, h: 30, color: '#2E9E9E', sign: true },
    { id: 'police', kind: 'hq', name: 'Police Station', icon: '👮', cx: 650, by: 2300, w: 330, h: 190, tall: 250, color: '#BFD3F0' },
    { id: 'detective', kind: 'hq', name: 'Detective Office', icon: '🕵️', cx: 1020, by: 2300, w: 260, h: 170, tall: 220, color: '#D9C7A8' },
    { id: 'studio', kind: 'hq', name: 'Banana TV Studio', icon: '📺', cx: 1360, by: 2300, w: 300, h: 180, tall: 230, color: '#F4D6E8' },
    { id: 'pressroom', kind: 'hq', name: 'Banana News Pressroom', icon: '🗞️', cx: 1360, by: 2100, w: 320, h: 180, tall: 220, color: '#F4D6E8' },
    { id: 'townhall', kind: 'hq', name: 'Town Hall', icon: '🏛️', cx: 1760, by: 2300, w: 330, h: 190, tall: 250, color: '#F6E2C0' },
    { id: 'dha_gate', kind: 'gate', name: 'Garden Heights Checkpoint', icon: '🚧', cx: 5650, by: 2010, w: 220, h: 150, color: '#CBD5E1' },
    { id: 'dha_forum', kind: 'game', game: 'interview', data: { case: 'debate' }, name: 'Lahore Council Forum', icon: '🏛️', cx: 6150, by: 1750, w: 360, h: 180, color: '#D9E8F5', access: 'gardenHeights' },
    { id: 'justice', kind: 'room', room: 'justiceCentre', name: 'Lahore Justice & Community Centre', icon: '⚖️', cx: 960, by: 2510, w: 440, h: 240, tall: 320, color: '#D8E1E8' },
    { id: 'dha_mansion', kind: 'room', room: 'gardenMansion', name: 'Garden Heights Mansion', icon: '🏡', cx: 6350, by: 2300, w: 340, h: 200, tall: 250, color: '#E7D8C5', access: 'gardenHeights' },
    { id: 'dha_offices', kind: 'room', room: 'councilOffice', name: 'Council Offices', icon: '🏢', cx: 6200, by: 980, w: 380, h: 210, tall: 280, color: '#BFD3F0', access: 'gardenHeights' },
    { id: 'm_dha', kind: 'metro', name: 'Garden Heights Station', icon: '🚇', cx: 6440, by: 2190, w: 170, h: 90, color: '#FF8A3D', access: 'gardenHeights' },
    { id: 'haveli', kind: 'room', room: 'myHaveli', name: 'Your haveli room', icon: '🏠', cx: 1450, by: 1100, w: 60, h: 30, color: '#E9B98C', sign: true },
    { id: 'gardenMarket', kind: 'shop', shop: 'bangles', name: 'Garden Arcade', icon: '🏬', cx: 5900, by: 2350, w: 270, h: 150, tall: 210, color: '#F2D8B8', access: 'gardenHeights' },
    { id: 'rescuepad', kind: 'game', game: 'helicopter', name: 'Community Rescue Helipad', icon: '🚁', cx: 3680, by: 1150, w: 72, h: 34, color: '#CFE8F3', sign: true },
    { id: 'goat', kind: 'goat', name: 'A friendly goat', icon: '🐐', cx: 3150, by: 1580, w: 60, h: 30, color: '#E8D3B0', sign: true },
  ],
  // spots people walk to (no door). r = how big the spot is.
  spots: {
    chowk: { x: 1180, y: 1460, r: 150 },     // the square with the pigeons
    lane: { x: 700, y: 1520, r: 90 },        // where the kids play lane cricket
    bazaar: { x: 2400, y: 1420, r: 100 },
    foodst: { x: 1400, y: 760, r: 110 },
    mosque: { x: 770, y: 740, r: 120 },
    park: { x: 3300, y: 1480, r: 160 },
    pitch: { x: 3050, y: 1700, r: 110 },
    gardens: { x: 3560, y: 1580, r: 120 },
    mall: { x: 2900, y: 2090, r: 110 },
    airport: { x: 2048, y: 2970, r: 120 },
    shalimar: { x: 4710, y: 1380, r: 160 },
    zoo: { x: 4320, y: 2390, r: 90 },
    liberty: { x: 5200, y: 2400, r: 90 },
    dha: { x: 6100, y: 1900, r: 180 },
    justice: { x: 960, y: 2470, r: 110 },
    studio: { x: 1360, y: 2300, r: 80 },
    pressroom: { x: 1360, y: 2100, r: 80 },
    bazaar: { x: 2400, y: 1420, r: 100 },
    dha_forum: { x: 6150, y: 1800, r: 100 },
  },
  plaza: { x: 1180, y: 1460, r: 150, fountain: 0 },   // the Chowk (no fountain: pigeons instead!)
  cars: [
    { id: 'r1', loop: 0, s: 0, speed: 95, kind: 'rickshaw', color: '#3FAE5A', lane: 0 },
    { id: 'r2', loop: 0, s: 2600, speed: 90, kind: 'rickshaw', color: '#FFD84D', lane: 0 },
    { id: 'b1', loop: 0, s: 5200, speed: 70, kind: 'bus', color: '#FF6B6B', lane: 1 },
    { id: 'r3', loop: 1, s: 0, speed: 100, kind: 'rickshaw', color: '#3FAE5A', lane: 0 },
    { id: 'q1', loop: 1, s: 2400, speed: 85, kind: 'qingqi', color: '#5BC0FF', lane: 1 },
    { id: 'r4', loop: 2, s: 600, speed: 92, kind: 'rickshaw', color: '#FFD84D', lane: 0 },
    { id: 'c1', loop: 2, s: 2800, speed: 110, kind: 'car', color: '#F4F4F4', lane: 1 },
    { id: 'r5', loop: 3, s: 0, speed: 95, kind: 'rickshaw', color: '#3FAE5A', lane: 0 },
    { id: 'b2', loop: 3, s: 2400, speed: 70, kind: 'bus', color: '#5BC0FF', lane: 1 },
    { id: 'r6', loop: 4, s: 900, speed: 92, kind: 'rickshaw', color: '#FFD84D', lane: 0 },
    { id: 'q2', loop: 4, s: 2500, speed: 85, kind: 'qingqi', color: '#FF8FB1', lane: 1 },
  ],
  // where the rickshaw can take you (a road point near each)
  rides: [
    { id: 'hotel', name: 'Mall Road Hotel', icon: '🏨', x: 2420, y: 1960, ox: 2420, oy: 1918 },
    { id: 'delhi', name: 'Delhi Gate (Walled City)', icon: '🧱', x: 1980, y: 1360, ox: 1908, oy: 1360 },
    { id: 'lahori', name: 'Lahori Gate (lane cricket)', icon: '🏏', x: 920, y: 1960, ox: 920, oy: 1895 },
    { id: 'food', name: 'Food Street', icon: '🍢', x: 1400, y: 820, ox: 1400, oy: 768 },
    { id: 'mosque', name: 'Badshahi Mosque', icon: '🕌', x: 770, y: 820, ox: 770, oy: 750 },
    { id: 'bazaar', name: 'Anarkali Bazaar', icon: '🛍️', x: 2300, y: 1960, ox: 2300, oy: 1895 },
    { id: 'minar', name: 'Iqbal Park & the Minar', icon: '🗼', x: 3300, y: 820, ox: 3300, oy: 900 },
    { id: 'airport', name: 'Lahore Airport', icon: '✈️', x: 2048, y: 2620, ox: 2048, oy: 2700 },
    { id: 'shalimar', name: 'Shalimar Gardens', icon: '🌸', x: 4710, y: 1960, ox: 4710, oy: 1950 },
    { id: 'zoo', name: 'Lahore Zoo', icon: '🦒', x: 4320, y: 2620, ox: 4320, oy: 2572 },
    { id: 'liberty', name: 'Liberty Market', icon: '🛍️', x: 5200, y: 2620, ox: 5200, oy: 2572 },
    { id: 'dha_gate', name: 'Garden Heights Checkpoint', icon: '🚘', x: 5650, y: 1960, ox: 5650, oy: 1910 },
    { id: 'dha_forum', name: 'Lahore Council Forum', icon: '🏛️', x: 6150, y: 1960, ox: 6150, oy: 1910 },
    { id: 'stadium', name: 'Cricket Stadium', icon: '🏟️', x: 4790, y: 2620, ox: 4790, oy: 2580 },
  ],
  items: [
    { id: 'kite', item: 'kite', icon: '🪁', at: { x: 3420, y: 1080 }, quest: 'lahore' },
    { id: 'bangle', item: 'bangle', icon: '💍', at: { x: 2520, y: 1700 }, quest: 'bangle' },
    { id: 'awning', item: 'bazaarkitten', icon: '🐱', at: { x: 2330, y: 1760 } },
  ],
};

// 👫 Lahoris. look = how they're drawn. day = where they are each hour.
const P = (skin, top, hair, trousers, extra = {}) => ({ type: 'person', colors: { main: top, second: hair, third: trousers }, look: { skin, hair: 'short', headwear: 'none', glasses: false, size: 'grown', outfit: 'kameez', ...extra } });
export const PEOPLE_LHR = [
  { id: 'mangobot', name: 'Mayor Mango Bot', face: '🤖', look: P('#E0AC69', '#F0A52B', '#40546A', '#33475B', { size: 'grown', outfit: 'suit', glasses: true }), voice: { pitch: 1.15, speed: 1.0, flavour: 'bubbly' }, day: [[0, 'home'], [7, 'townhall'], [19, 'townhall']] },
  { id: 'felix', name: 'Felix, the flip-flop campaigner', face: '🎭', look: P('#C68642', '#E25C5C', '#2E2A33', '#5B4B61', { size: 'grown', outfit: 'kameez' }), voice: { pitch: 1.0, speed: 1.0, flavour: 'bubbly' }, day: [[0, 'home'], [8, 'chowk'], [18, 'home']] },
  { id: 'whiskers', name: 'Mr Whiskers (learning to make amends)', face: '🐱', look: P('#C68642', '#6C4B78', '#2E2A33', '#3E3547', { size: 'grown', outfit: 'kameez' }), voice: { pitch: 0.85, speed: 1.0, flavour: 'deep' }, day: [[0, 'home'], [8, 'bazaar'], [18, 'home']] },
  { id: 'agentzuzu', name: 'Agent Zuzu, puzzle spy', face: '🕵️‍♀️', look: P('#E0AC69', '#416B7A', '#2E2A33', '#293F50', { size: 'grown', outfit: 'suit' }), voice: { pitch: 1.15, speed: 1.1, flavour: 'soft' }, day: [[0, 'home'], [9, 'books'], [18, 'home']] },
  { id: 'crinkle', name: 'Councillor Crinkle (fictional)', face: '🎩', look: P('#A86B3C', '#7A4E2D', '#2E2A33', '#49392E', { size: 'grown', outfit: 'suit', glasses: true }), voice: { pitch: 0.85, speed: 0.95, flavour: 'deep' }, day: [[0, 'home'], [8, 'dha_forum'], [18, 'home']] },
  { id: 'penny', name: 'Penny Peel, Banana News editor', face: '🎤', look: P('#E0AC69', '#E25C5C', '#2E2A33', '#3B4557', { size: 'grown', outfit: 'suit', hair: 'bun' }), voice: { pitch: 1.15, speed: 1.05, flavour: 'bubbly' }, day: [[0, 'home'], [8, 'pressroom'], [18, 'home']] },
  { id: 'beep3', name: 'BEEP-3, Banana News critic', face: '🤖', look: P('#C68642', '#6B5BD6', '#2E2A33', '#3C4560', { size: 'grown', outfit: 'suit' }), voice: { pitch: 1.35, speed: 1.1, flavour: 'bubbly' }, day: [[0, 'home'], [8, 'studio'], [18, 'home']] },
  { id: 'counsellor', name: 'Counsellor Sana', face: '🧑‍⚕️', look: P('#8D5524', '#5BC0FF', '#2E2A33', '#EAF4F7', { size: 'grown', outfit: 'suit' }), voice: { pitch: 1.0, speed: 1.0, flavour: 'soft' }, day: [[0, 'home'], [8, 'justice'], [18, 'home']] },
  { id: 'rehan', name: 'Auditor Rehan', face: '🧾', look: P('#A86B3C', '#426B77', '#2E2A33', '#304A54', { size: 'grown', outfit: 'suit', glasses: true }), voice: { pitch: 0.9, speed: 1.0, flavour: 'deep' }, day: [[0, 'home'], [8, 'dha_forum'], [18, 'home']] },
  { id: 'amina', name: 'Dr. Amina Rahman, Council Host', face: '👩‍💼', look: P('#C68642', '#6B4E8A', '#2E2A33', '#4E3B63', { size: 'grown', outfit: 'suit', hair: 'bun' }), voice: { pitch: 1.0, speed: 0.95, flavour: 'soft' }, day: [[0, 'home'], [8, 'dha_forum'], [18, 'home']] },
  { id: 'samira', name: 'Samira, Mayor’s Secretary', face: '👩‍💼', look: P('#8D5524', '#34445F', '#2E2A33', '#26334B', { size: 'grown', outfit: 'suit', hair: 'bun' }), voice: { pitch: 1.0, speed: 1.0, flavour: 'soft' }, day: [[0, 'home'], [8, 'townhall'], [19, 'home']] },
  { id: 'akram', name: 'Chacha Akram', face: '☕', look: P('#C68642', '#FFF8EA', '#DDDDDD', '#FFF8EA', { headwear: 'topi', waistcoat: '#7A4E2D', beard: '#E8E8E8' }),
    voice: { pitch: 0.75, speed: 0.85, flavour: 'deep' }, day: [[0, 'home'], [6, 'dhaba'], [22, 'home']] },
  { id: 'ayesha', name: 'Ayesha', face: '🧕', look: { type: 'person', colors: { main: '#7FD17A', second: '#2E2A33', third: '#7FD17A' }, look: { skin: '#8D5524', hair: 'long', headwear: 'hijab', hijabColor: '#FF8FB1', size: 'kid', outfit: 'kameez' } },
    voice: { pitch: 1.35, speed: 1.1, flavour: 'bubbly' }, day: [[0, 'home'], [8, 'chowk'], [11, 'kites'], [14, 'chowk'], [17, 'lane'], [19, 'home']] },
  { id: 'ali', name: 'Ali', face: '🏏', look: P('#8D5524', '#5BC0FF', '#2E2A33', '#FFF8EA', { size: 'kid', hair: 'buzz' }),
    voice: { pitch: 1.5, speed: 1.3, flavour: 'squeaky' }, day: [[0, 'home'], [8, 'lane'], [12, 'chowk'], [13, 'lane'], [19, 'home']] },
  { id: 'nani', name: 'Nani', face: '👵', look: P('#A86B3C', '#E9E3F5', '#FFFFFF', '#E9E3F5', { dupatta: '#FFFFFF', hair: 'bun', glasses: true }),
    voice: { pitch: 1.1, speed: 0.75, flavour: 'soft' }, day: [[0, 'home'], [9, 'chowk'], [12, 'home'], [16, 'chowk'], [18, 'home']] },
  { id: 'javed', name: 'Abbu Javed', face: '🛺', look: P('#A86B3C', '#5B7BD6', '#2E2A33', '#5B7BD6', { beard: '#2E2A33' }),
    voice: { pitch: 0.85, speed: 1.0, flavour: 'deep' }, day: [[0, 'home'], [7, 'airport'], [11, 'mall'], [15, 'airport'], [20, 'home']] },
  { id: 'bilal', name: 'Bilal', face: '🪁', look: P('#C68642', '#FF8A3D', '#2E2A33', '#FFF8EA', { size: 'teen', hair: 'curly' }),
    voice: { pitch: 1.1, speed: 1.15, flavour: 'bubbly' }, day: [[0, 'home'], [8, 'kites'], [16, 'park'], [19, 'home']] },
  { id: 'sana', name: 'Sana', face: '🎨', look: P('#E0AC69', '#FFD84D', '#3B2F2F', '#6B5BD6', { dupatta: '#FF6B6B', hair: 'long' }),
    voice: { pitch: 1.2, speed: 1.1, flavour: 'bubbly' }, day: [[0, 'home'], [8, 'truckart'], [13, 'bazaar'], [14, 'truckart'], [19, 'home']] },
  { id: 'hina', name: 'Officer Hina', face: '👮‍♀️', look: { type: 'person', colors: { main: '#2B5FAF', second: '#2E2A33', third: '#2B3A55' }, look: { skin: '#C68642', hair: 'bun', headwear: 'cap', hijabColor: '#2B3A55', size: 'grown' } },
    voice: { pitch: 1.05, speed: 1.0, flavour: 'soft' }, day: [[0, 'home'], [7, 'airport'], [13, 'mall'], [15, 'airport'], [21, 'home']] },
  { id: 'hafeez', name: 'Hafeez Sahib', face: '🍯', look: P('#C68642', '#FFE08A', '#3B2F2F', '#FFF8EA', { headwear: 'topi', hijabColor: '#FF8FB1', beard: '#3B2F2F' }),
    voice: { pitch: 0.9, speed: 1.05, flavour: 'bubbly' }, day: [[0, 'home'], [6, 'sweets'], [22, 'home']] },
  { id: 'rukhsana', name: 'Auntie Rukhsana', face: '💍', look: P('#C68642', '#C9A7FF', '#2E2A33', '#C9A7FF', { dupatta: '#FFD84D', hair: 'long' }),
    voice: { pitch: 1.15, speed: 1.2, flavour: 'bubbly' }, day: [[0, 'home'], [9, 'bangles'], [20, 'home']] },
  { id: 'zain', name: 'Zain', face: '🧢', look: P('#E0AC69', '#FF6B6B', '#2E2A33', '#2B3A55', { size: 'kid', outfit: 'tee', headwear: 'cap', hijabColor: '#3FAE5A' }),
    voice: { pitch: 1.45, speed: 1.25, flavour: 'squeaky' }, day: [[0, 'home'], [8, 'lane'], [15, 'pitch'], [19, 'home']] },
  { id: 'fatima', name: 'Fatima', face: '👧', look: P('#8D5524', '#FF8FB1', '#2E2A33', '#FF8FB1', { size: 'kid', hair: 'puffs', dupatta: '#FFE08A' }),
    voice: { pitch: 1.55, speed: 1.2, flavour: 'squeaky' }, day: [[0, 'home'], [9, 'chowk'], [13, 'lane'], [17, 'chowk'], [19, 'home']] },
  { id: 'omar', name: 'Omar', face: '👦', look: P('#C68642', '#3FAE5A', '#2E2A33', '#FFF8EA', { size: 'kid', hair: 'curly' }),
    voice: { pitch: 1.5, speed: 1.3, flavour: 'squeaky' }, day: [[0, 'home'], [8, 'lane'], [12, 'park'], [16, 'lane'], [19, 'home']] },
  { id: 'dada', name: 'Dada Ji', face: '👴', look: P('#A86B3C', '#F4E3C3', '#FFFFFF', '#F4E3C3', { headwear: 'turban', hijabColor: '#FFFFFF', beard: '#FFFFFF', glasses: true, waistcoat: '#3B2F2F' }),
    voice: { pitch: 0.7, speed: 0.8, flavour: 'deep' }, day: [[0, 'home'], [7, 'chowk'], [13, 'home'], [16, 'park'], [19, 'home']] },
  { id: 'shazia', name: 'Auntie Shazia', face: '🛍️', look: P('#E0AC69', '#FF8A3D', '#2E2A33', '#FF8A3D', { dupatta: '#5BC0FF', hair: 'long' }),
    voice: { pitch: 1.1, speed: 1.15, flavour: 'bubbly' }, day: [[0, 'home'], [10, 'bazaar'], [14, 'chowk'], [18, 'home']] },
  { id: 'mia', name: 'Mia the traveller', face: '🎒', look: { type: 'person', colors: { main: '#5BC0FF', second: '#FFD84D', third: '#2B5FAF' }, look: { skin: '#FFDBB4', hair: 'bun', headwear: 'none', size: 'teen' } },
    voice: { pitch: 1.25, speed: 1.05, flavour: 'soft' }, day: [[0, 'home'], [8, 'mosque'], [11, 'foodst'], [14, 'bazaar'], [17, 'park'], [20, 'home']] },
  { id: 'kamran', name: 'Guide Kamran', face: '🕌', look: P('#C68642', '#FFFFFF', '#2E2A33', '#FFFFFF', { headwear: 'topi', beard: '#2E2A33', waistcoat: '#2B5FAF' }),
    voice: { pitch: 0.85, speed: 0.85, flavour: 'soft' }, day: [[0, 'home'], [7, 'mosque'], [20, 'home']] },
  { id: 'tariq', name: 'Coach Tariq', face: '🏏', look: P('#8D5524', '#3FAE5A', '#2E2A33', '#FFFFFF', { outfit: 'tee', headwear: 'cap', hijabColor: '#3FAE5A' }),
    voice: { pitch: 0.95, speed: 1.15, flavour: 'deep' }, day: [[0, 'home'], [7, 'pitch'], [12, 'foodst'], [13, 'pitch'], [19, 'home']] },
  { id: 'farah', name: 'Farah', face: '🍢', look: P('#C68642', '#FF6B6B', '#2E2A33', '#FF6B6B', { dupatta: '#FFE08A', hair: 'bun' }),
    voice: { pitch: 1.2, speed: 1.2, flavour: 'bubbly' }, day: [[0, 'home'], [11, 'foodst'], [23, 'home']] },
  { id: 'karim', name: 'Baba Karim', face: '🕊️', look: P('#A86B3C', '#7FE3D3', '#CCCCCC', '#FFF8EA', { headwear: 'turban', hijabColor: '#5BC0FF', beard: '#CCCCCC' }),
    voice: { pitch: 0.8, speed: 0.8, flavour: 'soft' }, day: [[0, 'home'], [6, 'chowk'], [19, 'home']] },
];

// 💬 What Lahoris say. learn: a phrase id from js/world/Phrases.js: saying it adds it to your phrasebook.
export const TALKS_LHR = {
  mangobot: { start: 'a', nodes: { a: { text: 'I am Mayor Mango Bot. While you explore another career, I keep routine public-service reminders moving. When you switch roles, the outgoing team hands over and your new career starts with a fresh mission.', end: true } } },
  felix: { start: 'a', nodes: { a: { text: 'I gave a big speech about keeping the Chowk clean, then dropped my own wrapper. That was hypocritical. I’m sorry, and I’ll help with the tidy-up and keep my promise this time.', end: true } } },
  whiskers: { start: 'a', nodes: { a: { text: 'I took a box of festival ribbons because I thought no one needed it. That was wrong. I returned it, apologised, and now I help the stall keep track of its supplies.', end: true } } },
  agentzuzu: { start: 'a', nodes: { a: { text: 'Agent Zuzu here! My spy work is pretend puzzle-solving. I never follow people or collect private information. Can you crack my public clue?', end: true } } },
  crinkle: { start: 'a', nodes: { a: { text: 'I hid a festival donation receipt because I wanted to look important. The independent review found it. I am returning the money and helping publish a clear report.', end: true } } },
  penny: { start: 'a', nodes: { a: { text: 'Welcome to Banana News! Ask a fair question, check the public facts, and remember to include the people affected by the story.', end: true } } },
  beep3: { start: 'a', nodes: { a: { text: 'BEEP-3 here. My review says the Mayor’s park plan is too slow! I can be blunt, but I will listen to your reply and publish a correction if I got a fact wrong.', end: true } } },
  counsellor: { start: 'a', nodes: { a: { text: 'This centre helps people talk through harm, return things, make amends, and get a fair review. Everyone deserves to be heard.', end: true } } },
  rehan: { start: 'a', nodes: { a: { text: 'I’m Auditor Rehan. We check the records carefully, keep people’s details private, and let an independent reviewer handle concerns.', end: true } } },
  amina: { start: 'a', nodes: { a: { text: 'Welcome to the Lahore Council Forum. I’m Dr. Amina, a fictional council host. Let’s hear the community, check the facts, and agree on a fair plan together.', end: true } } },
  samira: { start: 'a', nodes: { a: { text: 'Hello, Mayor! I’m Samira, your secretary. Your phone has mission updates and your safety team settings. I’ll let you know when the city needs your help.', end: true } } },
  akram: { start: 'a', nodes: {
    a: { text: 'Assalam-o-Alaikum, {name}! Chai? The best chai in Lahore, they say. Well, I say!', choices: [{ text: 'Wa-Alaikum-Assalam!', next: 'b', learn: 'salaam' }, { text: 'Yes please!', next: 'c' }] },
    b: { text: 'Wah! Your Urdu is very good. Come inside, I will teach you to pour it from up high.', end: true },
    c: { text: 'Come in, come in! Say “Ek chai, please” and it is yours.', end: true, learn: 'ekchai' } } },
  ayesha: { start: 'a', nodes: {
    a: { text: '{name}! You came to Lahore! Kya haal hai? (How are you?)', choices: [{ text: 'Theek hoon! (I am fine!)', next: 'b', learn: 'theek' }, { text: 'Hello!', next: 'b' }] },
    b: { text: 'Chalo! Let’s go! My city is SO big. Have you seen the pigeons in the Chowk?', end: true, learn: 'chalo' } } },
  ali: { start: 'a', nodes: {
    a: { text: 'Oye! Want to play cricket in the lane? Don’t hit Auntie’s window!', choices: [{ text: 'Let’s play! 🏏', game: 'cricket', level: 0 }, { text: 'Maybe later', end: true }] } } },
  zain: { start: 'a', nodes: {
    a: { text: 'I’m the captain of the Walled City Wonders! We need one more batter.', choices: [{ text: 'Count me in! 🏏', game: 'cricket' }, { text: 'Shabash, captain!', end: true, learn: 'shabash' }] } } },
  omar: { start: 'a', nodes: { a: { text: 'I hit a CHAKKA yesterday! That’s a six! It landed on a pigeon. The pigeon was fine.', end: true, learn: 'chakka' } } },
  fatima: { start: 'a', nodes: { a: { text: 'Look at my bangles! Red, green and gold. Auntie Rukhsana has a hundred colours!', end: true } } },
  nani: { start: 'a', nodes: {
    a: { text: 'Jeetay raho, beta. (Live long, child.) When I was little, we flew kites from morning till night.', choices: [{ text: 'Shukriya, Nani!', next: 'b', learn: 'shukriya' }, { text: 'Tell me more!', next: 'c' }] },
    b: { text: 'Such good manners! Come and eat with us one day.', end: true },
    c: { text: 'Lahore is a thousand years old, and every lane has a story. Even the pigeons know some!', end: true } } },
  javed: { start: 'a', nodes: {
    a: { text: 'Need a rickshaw? Tap the 🛺 button and one will come. Kitnay ka hai? Not much for you, friend!', end: true, learn: 'kitnay' } } },
  bilal: { start: 'a', nodes: {
    a: { text: 'Kites! Paper kites, cotton string, every colour. We fly them in the open park, never from roofs.', end: true } } },
  sana: { start: 'a', nodes: {
    a: { text: 'I paint trucks and rickshaws with flowers, peacocks and eyes. Want to paint one? Come into my workshop!', end: true } } },
  hina: { start: 'a', nodes: { a: { text: 'Welcome to Lahore! Keep your passport safe and enjoy the city. Khush aamdeed! (Welcome!)', end: true, learn: 'khushamdeed' } } },
  hafeez: { start: 'a', nodes: {
    a: { text: 'Jalebi! Hot and sticky and sweet. Mazaydar! (Delicious!)', end: true, learn: 'mazaydar' } } },
  rukhsana: { start: 'a', nodes: { a: { text: 'Bangles, bangles! Glass ones that jingle. Come and look at my stall, beta.', end: true } } },
  dada: { start: 'a', nodes: {
    a: { text: 'Ah, a traveller! Lahore Lahore hai, we say: Lahore is Lahore. There is nowhere quite like it.', choices: [{ text: 'Bohat acha!', next: 'b', learn: 'bohatacha' }, { text: 'It’s amazing!', next: 'b' }] },
    b: { text: 'Hahaha! Bohat acha, indeed. Very good!', end: true } } },
  shazia: { start: 'a', nodes: { a: { text: 'So much shopping, so little time! The Anarkali Bazaar is the oldest market in the city, you know.', end: true } } },
  mia: { start: 'a', nodes: { a: { text: 'Hi! I’m visiting too. Everyone here is so friendly. Someone gave me tea three times today!', end: true } } },
  kamran: { start: 'a', nodes: {
    a: { text: 'This is the Badshahi Mosque. It is a place of prayer, so we walk calmly and speak softly here.', next: 'b' },
    b: { text: 'Look at the red stone and the white marble domes. It was built more than 300 years ago.', end: true } } },
  tariq: { start: 'a', nodes: {
    a: { text: 'Ready for a proper match? 2 overs, 3 wickets. Bat well, bowl straight!', choices: [{ text: 'Let’s play! 🏏', game: 'cricket' }, { text: 'Not now, coach', end: true }] } } },
  farah: { start: 'a', nodes: { a: { text: 'Golgappay, chaat, lassi, kebabs! Come and eat at Food Street, all the stalls are open!', end: true } } },
  karim: { start: 'a', nodes: { a: { text: 'The pigeons know me. Scatter a few seeds and watch them dance!', end: true } } },
};

// 📋 Lahore quests. do: talk | take | zone | enter | interact | cutscene | ride | game
export const QUESTS_LHR = {
  // 🗺️ Lahore's piece of the Golden Banana Map (the big story across all the cities)
  mappiece: {
    title: 'The Golden Banana Map', icon: '🗺️', ask: 'My Dadi Jaan has a torn old map with a golden banana on it! She says the missing corner is hidden in Lahore. The clues are at the Fort, the mirror palace and the Shalimar fountains. Will you look?',
    steps: [
      { do: 'game', id: 'lantern', text: 'Clue 1: search the lantern tunnel under the Old Fort 🏮', where: 'fortgate' },
      { do: 'game', id: 'mirrors', text: 'Clue 2: light up the Sheesh Mahal mirrors ✨', where: 'sheesh' },
      { do: 'game', id: 'fountains', text: 'Clue 3: play the fountain tune at Shalimar ⛲', where: 'shalimar' },
      { do: 'interact', id: 'raja', text: 'Meet Raja, the old peacock in the Shalimar gardens 🦚', where: 'raja' },
    ],
    reward: { coins: 200 },
  },
  lahore: {
    title: 'Welcome to Lahore', icon: '🇵🇰',
    steps: [
      { do: 'interact', id: 'stamp', text: 'Get your passport stamped at the airport 🛂', where: 'airport' },
      { do: 'ride', id: 'any', text: 'Take a 🛺 rickshaw into the city (tap 🛺 Rickshaw)' },
      { do: 'talk', npc: 'akram', text: 'Say salaam to Chacha Akram at the Chai Dhaba', where: 'dhaba' },
      { do: 'game', id: 'chai', text: 'Make a cup of chai inside the Dhaba ☕', where: 'dhaba' },
      { do: 'enter', door: 'badshahi', text: 'Visit the Badshahi Mosque, calmly and quietly 🕌' },
      { do: 'take', item: 'kite', text: 'Bilal’s kite flew away! Find it in Iqbal Park 🪁' },
      { do: 'talk', npc: 'ayesha', text: 'Tell Ayesha the news (look in the Walled City)' },
    ],
    reward: { coins: 150 },
  },
  bangle: {
    title: 'The Lost Bangle', icon: '💍', ask: 'Hai hai! I dropped my best golden bangle somewhere in the bazaar. Your eyes are young, beta: can you find it?',
    steps: [
      { do: 'take', item: 'bangle', text: 'Find Auntie Rukhsana’s lost bangle in the bazaar' },
      { do: 'talk', npc: 'rukhsana', text: 'Give the bangle back to Auntie Rukhsana' },
    ],
    reward: { coins: 40 },
  },
  jalebi: {
    title: 'Hot Jalebi Delivery', icon: '🍯', ask: 'Dada Ji in the Chowk wants hot jalebi, but I am so busy! Make a batch in my kitchen and take it to him?',
    steps: [
      { do: 'game', id: 'jalebi', text: 'Make a batch of jalebi at the Sweet House' },
      { do: 'talk', npc: 'dada', text: 'Take the jalebi to Dada Ji in the Chowk' },
    ],
    reward: { coins: 40 },
  },
  shopping: {
    title: 'Carry the Shopping', icon: '🛍️', ask: 'Oof! I left my shopping bags at a stall in Anarkali Bazaar. Could you fetch them for me?',
    steps: [
      { do: 'zone', id: 'bazaar', text: 'Meet Auntie Shazia’s bags in Anarkali Bazaar' },
      { do: 'talk', npc: 'shazia', text: 'Carry the bags back to Auntie Shazia' },
    ],
    reward: { coins: 30 },
  },
  directions: {
    title: 'Which Way to the Minar?', icon: '🗺️', ask: 'I want to see the Minar-e-Pakistan but I keep getting lost! Can you show me the way to Iqbal Park?',
    steps: [
      { do: 'zone', id: 'park', text: 'Lead Mia to the Minar-e-Pakistan in Iqbal Park' },
      { do: 'talk', npc: 'mia', text: 'Tell Mia “Chalo!”: you made it!' },
    ],
    reward: { coins: 30 },
  },
  cricketcup: {
    title: 'The Lahore Cup', icon: '🏆', ask: 'Every summer we play for the Lahore Cup. Win three matches, then the Stadium Final, and the trophy is yours!',
    steps: [
      { do: 'game', id: 'cricket3', text: 'Win 3 levels of Banana Cricket' },
      { do: 'game', id: 'cricket10', text: 'Win the Stadium Final (level 10)' },
    ],
    reward: { coins: 200 },
  },
};

// quest-step chats (key = quest:step)
export const QUEST_TALKS_LHR = {
  'lahore:2': { npc: 'akram', nodes: {
    a: { text: 'Assalam-o-Alaikum, {name}! A traveller off the plane? Then you need chai!', choices: [{ text: 'Wa-Alaikum-Assalam!', next: 'b', learn: 'salaam' }] },
    b: { text: 'Come into my dhaba and I will show you how to make it. Boil, milk, pour from high!', end: true } } },
  'lahore:6': { npc: 'ayesha', nodes: {
    a: { text: '{name}!! You came all the way to Lahore! And you found Bilal’s kite? You’re a hero!', next: 'b' },
    b: { text: 'Nani says you must come for dinner. Our home is by the Chowk, the haveli with the wooden balcony. Khush aamdeed!', end: true, learn: 'khushamdeed' } } },
  'bangle:1': { npc: 'rukhsana', nodes: { a: { text: 'My golden bangle! Shukriya, shukriya! Here, a little thank-you.', end: true, learn: 'shukriya' } } },
  'jalebi:1': { npc: 'dada', nodes: { a: { text: 'Hot jalebi! Mazaydar! You are a good child. Here, for your pocket.', end: true, learn: 'mazaydar' } } },
  'shopping:1': { npc: 'shazia', nodes: { a: { text: 'Oof, you carried all of that? Bohat acha! Shukriya, beta!', end: true } } },
  'directions:1': { npc: 'mia', nodes: {
    a: { text: 'We made it! The Minar is SO tall. What do you say here when you’re off on an adventure?', choices: [{ text: 'Chalo! 🎉', next: 'b', learn: 'chalo' }, { text: 'Goodbye?', next: 'c' }] },
    b: { text: 'Chalo! Let’s go! Thanks for showing me the way!', end: true },
    c: { text: 'Ha! I think it’s “Chalo!”: let’s go! Thanks for showing me the way!', end: true } } },
};

// who gives which help quest (first chat starts it)
export const GIVERS_LHR = { rukhsana: 'bangle', hafeez: 'jalebi', shazia: 'shopping', mia: 'directions', tariq: 'cricketcup', bilal: 'mappiece' };

// 📮 the 10 Lahore landmark stamps for the passport
export const LAHORE_STAMPS = [['passport', '🛂', 'Airport'], ['badshahi', '🕌', 'Badshahi'], ['fort', '🏰', 'Fort'], ['minar', '🗼', 'Minar'], ['shalimar', '🌸', 'Shalimar'],
  ['museum', '🏛️', 'Museum'], ['zoo', '🦒', 'Zoo'], ['stadium', '🏟️', 'Stadium'], ['liberty', '🛍️', 'Liberty'], ['metro', '🚇', 'Metro']];
