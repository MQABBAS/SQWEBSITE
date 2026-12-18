// 🏝️ Banana Island town: the hand-made part (hero spots, people, talks and quests).
// The seeded generator in js/world/gen/Town.js fills in the rest (houses, trees, flowers).
// Pure data, so it loads the same in the browser, in Node tests and later on a server.

export const TOWN = {
  id: 'banana',
  seed: 'banana-island-1',
  W: 3072, H: 2048, cell: 32, chunk: 512,
  land: { cx: 1536, cy: 1040, rx: 1430, ry: 930 },
  ring: { cx: 1536, cy: 1040, rx: 1080, ry: 640, width: 84 },   // the loop road the toy cars drive on
  plaza: { x: 1536, y: 1040, r: 200, fountain: 66 },
  // every place you can walk into. cx = middle, by = the ground line in front of the building.
  // kind: game (opens a game), room (a side-view interior), shop / pets (opens a panel),
  // isle (goes to another island), ferry (to Sky Port)
  places: [
    { id: 'hall', kind: 'room', room: 'hall', name: 'Town Hall', icon: '🏛️', cx: 1536, by: 800, w: 270, h: 150, color: '#F4E3C3' },
    { id: 'home', kind: 'room', room: 'home', name: 'My Home', icon: '🏠', cx: 1536, by: 1390, w: 210, h: 120, color: '#FF8FB1' },
    { id: 'story', kind: 'game', game: 'story', name: 'The Story Tree', icon: '🌳', cx: 1000, by: 860, w: 150, h: 70, color: '#FFD84D' },
    { id: 'rally', kind: 'game', game: 'rally', name: 'Hill Road Garage', icon: '🏁', cx: 1040, by: 1270, w: 170, h: 110, color: '#8EC9FF' },
    { id: 'build', kind: 'game', game: 'build', name: "Builder's Yard", icon: '🧱', cx: 2060, by: 860, w: 160, h: 100, color: '#9BE36B' },
    { id: 'dash', kind: 'game', game: 'dash', name: 'Dash Track', icon: '🏃', cx: 2050, by: 1270, w: 170, h: 80, color: '#FFB35A' },
    { id: 'cafe', kind: 'room', room: 'cafe', name: 'Banana Café', icon: '☕', cx: 1170, by: 1540, w: 180, h: 110, color: '#FFE08A' },
    { id: 'shop', kind: 'shop', name: 'Corner Shop', icon: '🛒', cx: 1910, by: 1540, w: 170, h: 110, color: '#7FE3D3' },
    { id: 'squishy', kind: 'game', game: 'squishy', name: 'Squishy Studio', icon: '🧸', cx: 2300, by: 1100, w: 160, h: 100, color: '#FFB3D1' },
    { id: 'pets', kind: 'pets', name: 'Pet Den', icon: '🐾', cx: 780, by: 1100, w: 150, h: 100, color: '#C9A7FF' },
    { id: 'bridge', kind: 'isle', isle: 2, name: 'Bridge to Sunny Isle', icon: '🌴', cx: 2880, by: 1060, w: 60, h: 30, color: '#C98B4F', sign: true },
    { id: 'ferry', kind: 'ferry', name: 'Ferry to Sky Port', icon: '⛴️', cx: 1536, by: 1880, w: 60, h: 30, color: '#5BC0FF', sign: true },
  ],
  // other spots people walk to (no door)
  spots: {
    plaza: { x: 1536, y: 1140, r: 150 },
    bench: { x: 1090, y: 930, r: 60 },
    beach: { x: 760, y: 1700, r: 120 },
    dock: { x: 1600, y: 1850, r: 60 },
  },
  cars: [
    { id: 'car1', a: 0.0, speed: 0.11, color: '#FF6B6B', lane: 0 },
    { id: 'car2', a: 2.1, speed: 0.1, color: '#5BC0FF', lane: 0 },
    { id: 'car3', a: 4.2, speed: -0.12, color: '#FFD84D', lane: 1 },
  ],
  // little things to find (hidden in the generated part, chosen with the seed)
  items: [
    { id: 'wrench', item: 'wrench', icon: '🔧', where: 'filler', quest: 'wrench' },
    { id: 'kitten', item: 'kitten', icon: '🐱', at: { x: 1000, y: 800 }, quest: 'kitten' },
  ],
};

// 👫 Townsfolk. look = how they're drawn (any crew kind). voice = their babble voice.
// day = where they are from each hour (home = inside their house; plaza, bench… = spots; else a place id)
export const PEOPLE = [
  { id: 'mayor', name: 'Mayor Mango', face: '🎩', look: { type: 'person', colors: { main: '#6B5BD6', second: '#3B2F2F', third: '#2B3A55' }, look: { skin: '#C68642', hair: 'short', headwear: 'none', glasses: true, size: 'grown', sash: true } },
    voice: { pitch: 0.8, speed: 0.9, flavour: 'deep' }, day: [[0, 'home'], [8, 'hall'], [12, 'cafe'], [13, 'hall'], [18, 'plaza'], [20, 'home']] },
  { id: 'nana', name: 'Nana Plum', face: '🐰', look: { type: 'bunny', pattern: 'plain', colors: { main: '#E9E3F5', second: '#B79CFF', third: '#fff' } },
    voice: { pitch: 1.2, speed: 0.8, flavour: 'soft' }, day: [[0, 'home'], [7, 'bench'], [11, 'story'], [15, 'bench'], [19, 'home']] },
  { id: 'coco', name: 'Chef Coco', face: '🐼', look: { type: 'panda', pattern: 'plain', colors: { main: '#FFFFFF', second: '#2E2A33', third: '#FF8FB1' } },
    voice: { pitch: 1.0, speed: 1.0, flavour: 'bubbly' }, day: [[0, 'home'], [6, 'cafe'], [21, 'home']] },
  { id: 'pip', name: 'Mr Pip', face: '🦜', look: { type: 'parrot', pattern: 'plain', colors: { main: '#3FBF6B', second: '#FF5E5E', third: '#FFD84D' } },
    voice: { pitch: 1.5, speed: 1.25, flavour: 'squeaky' }, day: [[0, 'home'], [8, 'shop'], [18, 'plaza'], [20, 'home']] },
  { id: 'rusty', name: 'Rusty', face: '🐶', look: { type: 'dog', pattern: 'plain', colors: { main: '#C98B4F', second: '#7A4E2D', third: '#fff' } },
    voice: { pitch: 0.85, speed: 1.0, flavour: 'deep' }, day: [[0, 'home'], [8, 'rally'], [12, 'cafe'], [13, 'rally'], [19, 'home']] },
  { id: 'bea', name: 'Bea', face: '🦊', look: { type: 'fox', pattern: 'plain', colors: { main: '#FF8A3D', second: '#fff', third: '#2E2A33' } },
    voice: { pitch: 1.1, speed: 1.1, flavour: 'bubbly' }, day: [[0, 'home'], [7, 'build'], [17, 'plaza'], [20, 'home']] },
  { id: 'zip', name: 'Coach Zip', face: '🐱', look: { type: 'cat', pattern: 'tabby', colors: { main: '#A7B3C2', second: '#5E6B7A', third: '#fff' } },
    voice: { pitch: 1.05, speed: 1.3, flavour: 'bubbly' }, day: [[0, 'home'], [6, 'dash'], [12, 'plaza'], [13, 'dash'], [18, 'home']] },
  { id: 'fluff', name: 'Dr Fluff', face: '🐰', look: { type: 'bunny', pattern: 'plain', colors: { main: '#FFFFFF', second: '#FFB3C7', third: '#fff' } },
    voice: { pitch: 1.3, speed: 1.0, flavour: 'soft' }, day: [[0, 'home'], [8, 'pets'], [17, 'beach'], [19, 'home']] },
  { id: 'milo', name: 'Milo', face: '🧒', look: { type: 'person', colors: { main: '#FF6B6B', second: '#5A3A1E', third: '#2B5FAF' }, look: { skin: '#F1C27D', hair: 'curly', headwear: 'cap', glasses: false, size: 'kid' } },
    voice: { pitch: 1.4, speed: 1.2, flavour: 'squeaky' }, day: [[0, 'home'], [8, 'plaza'], [11, 'beach'], [14, 'dash'], [17, 'plaza'], [19, 'home']] },
  { id: 'ayesha', name: 'Ayesha', face: '🧕', look: { type: 'person', colors: { main: '#7FD17A', second: '#2E2A33', third: '#6B5BD6' }, look: { skin: '#8D5524', hair: 'long', headwear: 'hijab', hijabColor: '#FF8FB1', glasses: false, size: 'kid' } },
    voice: { pitch: 1.35, speed: 1.1, flavour: 'bubbly' }, day: [[0, 'home'], [8, 'story'], [11, 'plaza'], [14, 'build'], [17, 'bench'], [19, 'home']] },
  { id: 'pat', name: 'Postie Pat', face: '🐶', look: { type: 'dog', pattern: 'calico', colors: { main: '#F4E3C3', second: '#7A4E2D', third: '#2E2A33' } },
    voice: { pitch: 1.0, speed: 1.15, flavour: 'bubbly' }, day: [[0, 'home'], [7, 'hall'], [9, 'shop'], [10, 'cafe'], [11, 'pets'], [12, 'rally'], [13, 'dash'], [14, 'build'], [15, 'plaza'], [18, 'home']] },
  { id: 'finn', name: 'Captain Finn', face: '🐔', look: { type: 'chicken', pattern: 'plain', colors: { main: '#FFE066', second: '#fff', third: '#fff' } },
    voice: { pitch: 0.9, speed: 0.9, flavour: 'deep' }, day: [[0, 'home'], [6, 'dock'], [20, 'home']] },
];

// 💬 What people say. Each talk is a little graph: start → nodes; choices can set flags.
// {name} becomes the player's name. A talk can depend on a quest step (see Quests below).
export const TALKS = {
  mayor: { start: 'a', nodes: {
    a: { text: 'Hello, {name}! Welcome to Banana Island town. Every door here opens onto something fun.', choices: [{ text: 'What can I do here?', next: 'b' }, { text: 'Bye!', end: true }] },
    b: { text: 'Play at the Story Tree, race at the Garage, build at the Yard, or take the ferry to Sky Port and see the world!', end: true } } },
  nana: { start: 'a', nodes: {
    a: { text: 'Oh, hello dear. Lovely day for sitting under the Story Tree.', choices: [{ text: 'Tell me a story!', next: 'b' }, { text: 'See you later, Nana!', end: true }] },
    b: { text: 'Long ago a Gloom Crown stole the colours of the world… a brave hero brought them back. Maybe that was you?', end: true } } },
  coco: { start: 'a', nodes: {
    a: { text: 'Bonjour! Welcome to the Banana Café. Fresh banana bread today!', choices: [{ text: 'Yum!', next: 'b' }, { text: 'Bonjour means hello?', next: 'c' }] },
    b: { text: 'Come inside any time for a snack.', end: true },
    c: { text: 'Oui! It means hello in French. One day you can say it in Paris!', end: true, set: { word_bonjour: true } } } },
  pip: { start: 'a', nodes: { a: { text: 'Squawk! Hats, toys, treats! The Corner Shop has everything!', end: true } } },
  rusty: { start: 'a', nodes: {
    a: { text: 'Woof! I fix the rally cars at Hill Road Garage.', choices: [{ text: 'Can I help?', next: 'b' }, { text: 'Cool!', end: true }] },
    b: { text: 'I lost my lucky wrench somewhere in town. If you find it, bring it back!', end: true, start: 'wrench' } } },
  bea: { start: 'a', nodes: { a: { text: "Hi! I'm Bea. At the Builder's Yard you can build ANYTHING. Castles, rockets, a banana the size of a house!", end: true } } },
  zip: { start: 'a', nodes: { a: { text: 'Ready, steady, DASH! How far can you run on the Dash Track?', end: true } } },
  fluff: { start: 'a', nodes: { a: { text: 'Every pet needs food, cuddles and naps. The Pet Den can help you look after yours.', end: true } } },
  milo: { start: 'a', nodes: {
    a: { text: 'Wanna race to the fountain? I always win! …Mostly.', choices: [{ text: "You're on!", next: 'b' }, { text: 'Maybe later', end: true }] },
    b: { text: 'Ha! OK, OK, you win this time.', end: true } } },
  ayesha: { start: 'a', nodes: {
    a: { text: 'Assalam-o-Alaikum! That means "peace be with you". My family is from Lahore!', choices: [{ text: 'Assalam-o-Alaikum!', next: 'b', set: { word_salaam: true } }, { text: 'Cool!', next: 'b' }] },
    b: { text: "Shukriya! That's thank you. Maybe you can fly to Lahore one day.", end: true } } },
  pat: { start: 'a', nodes: { a: { text: "Post! Post! I deliver letters to every door on the island. I know every street!", end: true } } },
  finn: { start: 'a', nodes: { a: { text: 'Ahoy! My ferry takes you to Sky Port, where the planes fly all over the world.', end: true } } },
};

// 📋 Quests. Step `do` matches a sim event: talk (npc), interact (id), zone (id), enter (door),
// take (item), cutscene (id). The first step of 'welcome' is done in My Home.
export const QUESTS = {
  welcome: {
    title: 'Welcome to Banana World', icon: '🍌', onboarding: true,
    steps: [
      { do: 'interact', id: 'petbowl', text: 'Feed your pet: tap the 🥣 bowl' },
      { do: 'zone', id: 'plaza', text: 'Go outside to the fountain' },
      { do: 'talk', npc: 'nana', text: 'Someone needs help! Talk to Nana Plum at the Story Tree', where: 'story' },
      { do: 'take', item: 'kitten', text: 'Rescue the kitten from the Story Tree' },
      { do: 'cutscene', id: 'news', text: 'Banana News!' },
      { do: 'talk', npc: 'mayor', text: 'The Mayor wants to see you', where: 'hall' },
      { do: 'enter', door: 'ferry', text: 'Take the ferry to Sky Port ⛴️' },
    ],
    reward: { coins: 100, passport: true },
  },
  wrench: {
    title: "Rusty's Lucky Wrench", icon: '🔧',
    steps: [
      { do: 'take', item: 'wrench', text: "Find Rusty's lucky wrench somewhere in town" },
      { do: 'talk', npc: 'rusty', text: 'Bring the wrench back to Rusty at the Garage' },
    ],
    reward: { coins: 40 },
  },
};

// special talks while a quest step is waiting for that person
export const QUEST_TALKS = {
  'welcome:2': { npc: 'nana', nodes: { a: { text: 'Oh {name}, thank goodness! My kitten Pudding climbed up the Story Tree and can\'t get down! Can you help?', end: true } } },
  'welcome:5': { npc: 'mayor', nodes: {
    a: { text: '{name}! Everyone is talking about how you saved Pudding. Banana Island is proud of you!', next: 'b' },
    b: { text: 'Here is your very own 🛂 Banana Passport. With it you can travel the whole world!', next: 'c' },
    c: { text: 'My friend Chacha Akram in Lahore needs a helper at his chai stall! Take the ferry to Sky Port and buy a ticket when you have saved enough coins. Shukriya!', end: true } } },
  'wrench:1': { npc: 'rusty', nodes: { a: { text: 'My lucky wrench! Woof woof! Thank you! Here, have some coins.', end: true } } },
};
