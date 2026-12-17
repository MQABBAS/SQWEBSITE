// 🇵🇰 Lahore's rooms (side view). map + door say where "Outside" leads. npc: a Lahori who works
// here (talk to them like in the street). Each room has its own small jobs and treats.
export const ROOMS_LHR = {
  lhe: {
    name: 'Lahore Airport', icon: '✈️', map: 'lahore', door: 'airport', music: 'lahoreIn', style: 'lahore', width: 1500, floor: '#C9B79A', trim: '#2E8B57',
    zones: [{ x: 0, w: 700, name: 'Arrivals hall', wall: '#F2EBDD' }, { x: 700, w: 800, name: 'Passport control', wall: '#E9F2EC' }],
    spots: [
      { id: 'exit', x: 90, art: 'door', icon: '🛺', label: 'Out to the city (rickshaws!)', do: 'exit' },
      { id: 'poster', x: 360, art: 'poster', icon: '🗣️', label: 'Urdu phrase practice', do: 'quiz' },
      { id: 'flyhome', x: 600, art: 'gate', icon: '✈️', label: 'Fly home (ticket paid)', do: 'flyhome' },
      { id: 'stamp', x: 980, art: 'desk', icon: '🛂', label: 'Passport control', do: 'stamp', npc: 'hina' },
      { id: 'bags', x: 1300, art: 'bags', icon: '🧳', label: 'Baggage belt', do: 'bags' },
    ],
  },
  hotel: {
    name: 'Mall Road Hotel', icon: '🏨', map: 'lahore', door: 'hotel', music: 'lahoreIn', style: 'lahore', width: 1600, floor: '#B5835A', trim: '#E25C5C',
    zones: [{ x: 0, w: 800, name: 'Your room', wall: '#FFF1DC' }, { x: 800, w: 800, name: 'Balcony & desk', wall: '#E8F4FF' }],
    spots: [
      { id: 'exit', x: 90, art: 'door', icon: '🚪', label: 'Go outside', do: 'exit' },
      { id: 'bed', x: 330, art: 'bed', icon: '🛏️', label: 'Nap (skip to morning)', do: 'nap' },
      { id: 'wardrobe', x: 540, art: 'wardrobe', icon: '👕', label: 'Wardrobe', do: 'wardrobe' },
      { id: 'mirror', x: 700, art: 'mirror', icon: '🪞', label: 'Character Studio', do: 'studio' },
      { id: 'book', x: 960, art: 'book', icon: '📗', label: 'My Urdu phrasebook', do: 'quiz' },
      { id: 'trophy', x: 1180, art: 'trophy', icon: '🏆', label: 'Trophy shelf', do: 'trophy' },
      { id: 'tea', x: 1420, art: 'table', icon: '☕', label: 'Room service chai (🪙 2)', do: 'food', menu: 'dhaba' },
    ],
  },
  dhaba: {
    name: 'Chacha Akram’s Chai Dhaba', icon: '☕', map: 'lahore', door: 'dhaba', music: 'lahoreIn', style: 'lahore', width: 1300, floor: '#8E6A48', trim: '#FFD84D',
    zones: [{ x: 0, w: 1300, name: 'Chai Dhaba', wall: '#F5E1C0' }],
    spots: [
      { id: 'exit', x: 90, art: 'door', icon: '🚪', label: 'Go outside', do: 'exit' },
      { id: 'akram', x: 380, art: 'npc', npc: 'akram', icon: '💬', label: 'Talk to Chacha Akram', do: 'talk' },
      { id: 'stove', x: 600, art: 'stove', icon: '🫖', label: 'Make chai! (minigame)', do: 'play', game: 'chai' },
      { id: 'tawa', x: 780, art: 'emoji', big: '🥞', icon: '🥞', label: 'Flip parathas! (minigame)', do: 'play', game: 'cook', data: { dish: 'paratha' } },
      { id: 'charpai', x: 1020, art: 'charpai', icon: '🍵', label: 'Sit and order', do: 'food', menu: 'dhaba' },
    ],
  },
  sweets: {
    name: 'Hafeez Sweet House', icon: '🍥', map: 'lahore', door: 'sweets', music: 'lahoreIn', style: 'lahore', width: 1300, floor: '#D8B892', trim: '#FF8FB1',
    zones: [{ x: 0, w: 1300, name: 'Sweet House', wall: '#FFEFF4' }],
    spots: [
      { id: 'exit', x: 90, art: 'door', icon: '🚪', label: 'Go outside', do: 'exit' },
      { id: 'hafeez', x: 360, art: 'npc', npc: 'hafeez', icon: '💬', label: 'Talk to Hafeez Sahib', do: 'talk' },
      { id: 'pan', x: 620, art: 'pan', icon: '🍯', label: 'Make jalebi! (minigame)', do: 'play', game: 'jalebi' },
      { id: 'counter', x: 960, art: 'sweetcase', icon: '🍬', label: 'Buy sweets', do: 'food', menu: 'sweets' },
    ],
  },
  kites: {
    name: 'Bilal’s Kite Shop', icon: '🪁', map: 'lahore', door: 'kites', music: 'lahoreIn', style: 'lahore', width: 1300, floor: '#C9A27A', trim: '#5BC0FF',
    zones: [{ x: 0, w: 1300, name: 'Kite Shop', wall: '#EAF6FF' }],
    spots: [
      { id: 'exit', x: 90, art: 'door', icon: '🚪', label: 'Go outside', do: 'exit' },
      { id: 'bilal', x: 360, art: 'npc', npc: 'bilal', icon: '💬', label: 'Talk to Bilal', do: 'talk' },
      { id: 'rack', x: 640, art: 'kiterack', icon: '🪁', label: 'Choose a kite', do: 'kiteshop' },
      { id: 'paintkite', x: 820, art: 'easel', icon: '🎨', label: 'Paint your own kite', do: 'play', game: 'paint', data: { mode: 'kite' } },
      { id: 'fly', x: 1080, art: 'gardendoor', icon: '🌳', label: 'Fly kites in the park (minigame)', do: 'play', game: 'kite' },
    ],
  },
  ayeshaHome: {
    name: 'Ayesha’s family home', icon: '🏡', map: 'lahore', door: 'ayesha', music: 'lahoreIn', style: 'lahore', width: 2600, floor: '#B9835B', trim: '#3FAE5A',
    zones: [{ x: 0, w: 1200, name: 'Courtyard', wall: '#FFF4E0' }, { x: 1200, w: 800, name: 'Family room', wall: '#F0E8FF' }, { x: 2000, w: 600, name: 'Kitchen & stairs', wall: '#FFEFD6' }],
    spots: [
      { id: 'exit', x: 90, art: 'door', icon: '🚪', label: 'Go outside', do: 'exit' },
      { id: 'nani', x: 330, art: 'npc', npc: 'nani', icon: '💬', label: 'Talk to Nani', do: 'talk' },
      { id: 'story', x: 480, art: 'charpai', icon: '📖', label: 'Story time with Nani', do: 'story' },
      { id: 'ali', x: 680, art: 'npc', npc: 'ali', icon: '🏏', label: 'Ali wants to play cricket', do: 'talk' },
      { id: 'marbles', x: 840, art: 'emoji', big: '🔵', icon: '🔵', label: 'Marbles with Ali', do: 'play', game: 'marbles' },
      { id: 'abbu', x: 1040, art: 'emoji', big: '🛺', icon: '🔧', label: 'Help Abbu fix his rickshaw', do: 'play', game: 'fixride' },
      { id: 'dinner', x: 1320, art: 'dastar', icon: '🍽️', label: 'Family dinner (free!)', do: 'food', menu: 'ayesha', free: true },
      { id: 'ludo', x: 1600, art: 'table', icon: '🎲', label: 'Family games (Party Pack)', do: 'game', game: 'party' },
      { id: 'goat', x: 1860, art: 'goat', icon: '🐐', label: 'Feed Badal the goat', do: 'goat' },
      { id: 'kheer', x: 2120, art: 'stove', icon: '🍮', label: 'Cook kheer with Nani', do: 'play', game: 'kheer' },
      { id: 'roof', x: 2400, art: 'emoji', big: '🪜', icon: '🌙', label: 'Up to the roof (sleepover!)', do: 'room', room: 'ayeshaRoof', needs: 'family' },
    ],
  },
  ayeshaRoof: {
    name: 'The rooftop', icon: '🌙', map: 'lahore', door: 'ayesha', music: 'lahoreIn', style: 'lahore', width: 1500, floor: '#C9A27A', trim: '#7A5CFF', night: true,
    zones: [{ x: 0, w: 1500, name: 'Rooftop under the stars', wall: '#1E2350' }],
    spots: [
      { id: 'down', x: 90, art: 'emoji', big: '🪜', icon: '⬇️', label: 'Back downstairs', do: 'room', room: 'ayeshaHome' },
      { id: 'stars', x: 360, art: 'emoji', big: '🔭', icon: '✨', label: 'Count the stars with Ayesha', do: 'stars' },
      { id: 'owl', x: 640, art: 'emoji', big: '🦉', icon: '👻', label: 'Ghost story time…', do: 'owl' },
      { id: 'coop', x: 900, art: 'emoji', big: '🕊️', icon: '🕊️', label: 'Say goodnight to the pigeons', do: 'coop' },
      { id: 'sleep', x: 1200, art: 'charpai', icon: '😴', label: 'Sleep on the charpai (sleepover!)', do: 'sleepover' },
    ],
  },
  // 🌙 a secret haveli rooftop, found by following the pigeons: the whole city lit up at night
  secretRoof: {
    name: 'The secret rooftop', icon: '🌙', map: 'lahore', door: 'secretroof', music: 'lahoreRoof', style: 'lahore', width: 1700, floor: '#B98E66', trim: '#2E6B5A', night: true, skyline: true,
    zones: [{ x: 0, w: 1700, name: 'A secret rooftop over the old city', wall: '#1B1F4A' }],
    spots: [
      { id: 'exit', x: 90, art: 'emoji', big: '🪜', icon: '⬇️', label: 'Climb back down', do: 'exit' },
      { id: 'mosque', x: 380, art: 'emoji', big: '🕌', icon: '✨', label: 'Look at the mosque lights', do: 'view', say: 'The great mosque glows white and gold, calm and quiet. Bohat khoobsurat!' },
      { id: 'fort', x: 660, art: 'emoji', big: '🏰', icon: '✨', label: 'Look at the Fort', do: 'view', say: 'The old Fort walls are lit up in warm gold. Long ago, elephants walked up its wide steps!' },
      { id: 'bench', x: 940, art: 'emoji', big: '🪑', icon: '🎵', label: 'Sit and listen', do: 'listen' },
      { id: 'minar', x: 1220, art: 'emoji', big: '🗼', icon: '✨', label: 'Look at the Minar', do: 'view', say: 'Minar-e-Pakistan shines like a white flower in the park. Kites sleep there at night too.' },
      { id: 'pigeon', x: 1500, art: 'emoji', big: '🕊️', icon: '🕊️', label: 'Thank the pigeon with the ribbon', do: 'view', say: 'The pigeon with the blue ribbon coos. She led you here! “Gutar-goo.” This rooftop is your secret now.' },
    ],
  },
  // 🏠 your own room in an old haveli: decorate it, nap on the charpai, neighbours drop by
  myHaveli: {
    name: 'Your haveli room', icon: '🏠', map: 'lahore', door: 'haveli', music: 'lahoreIn', style: 'lahore', width: 1700, floor: '#B5835A', trim: '#2E9E9E',
    zones: [{ x: 0, w: 1700, name: 'Your room in an old haveli', wall: '#F3DDB8' }],
    spots: [
      { id: 'exit', x: 90, art: 'door', icon: '🚪', label: 'Go outside', do: 'exit' },
      { id: 'decorate', x: 330, art: 'emoji', big: '🛍️', icon: '🎨', label: 'Decorate your room', do: 'decor' },
      { id: 'jharokha', x: 600, art: 'emoji', big: '🪟', icon: '🪟', label: 'Sit in the jharokha window', do: 'view', say: 'From the carved wooden window you watch the lane: a bicycle bell, kites above, and someone selling hot roasted peanuts.' },
      { id: 'charpai', x: 880, art: 'charpai', icon: '💤', label: 'Nap on the charpai', do: 'nap' },
      { id: 'photos', x: 1140, art: 'emoji', big: '🖼️', icon: '🏆', label: 'Your photo wall', do: 'photowall' },
      { id: 'neighbour', x: 1420, art: 'emoji', big: '🚪', icon: '🫖', label: 'Who’s knocking?', do: 'neighbour' },
      { id: 'd_lights', x: 470, art: 'emoji', big: '💡', icon: '✨', label: 'Fairy lights', decor: 'lights', do: 'view', say: 'Twinkly fairy lights, like at a wedding!' },
      { id: 'd_chest', x: 740, art: 'emoji', big: '🧰', icon: '🎨', label: 'Truck-art chest', decor: 'chest', do: 'view', say: 'A chest painted with flowers and peacocks, just like a Lahore truck.' },
      { id: 'd_cushions', x: 1010, art: 'emoji', big: '🛋️', icon: '🛋️', label: 'Cushions', decor: 'cushions', do: 'view', say: 'Soft embroidered cushions. Perfect for reading.' },
      { id: 'd_plant', x: 1280, art: 'emoji', big: '🪴', icon: '🪴', label: 'Plant', decor: 'plant', do: 'view', say: 'A happy green plant. Water it with a little pani!' },
      { id: 'd_lantern', x: 1560, art: 'emoji', big: '🏮', icon: '🏮', label: 'Hanging lantern', decor: 'lantern', do: 'view', say: 'A brass lantern that throws star patterns on the wall.' },
    ],
  },
  tailor: {
    name: 'Master Saleem’s Tailor Shop', icon: '🧵', map: 'lahore', door: 'tailor', music: 'lahoreIn', style: 'lahore', width: 1300, floor: '#B5835A', trim: '#B79CFF',
    zones: [{ x: 0, w: 1300, name: 'Tailor & mehndi', wall: '#F7E6CF' }],
    spots: [
      { id: 'exit', x: 90, art: 'door', icon: '🚪', label: 'Go outside', do: 'exit' },
      { id: 'design', x: 380, art: 'emoji', big: '🧵', icon: '✂️', label: 'Design your own kurta', do: 'play', game: 'tailor' },
      { id: 'mirror', x: 640, art: 'mirror', icon: '🪞', label: 'Wardrobe', do: 'wardrobe' },
      { id: 'mehndi', x: 920, art: 'emoji', big: '✋', icon: '🌿', label: 'Mehndi designer', do: 'play', game: 'paint', data: { mode: 'mehndi' } },
    ],
  },
  gardenMansion: {
    name: 'Garden Heights Mansion', icon: '🏡', map: 'lahore', door: 'dha_mansion', music: 'lahoreIn', style: 'lahore', width: 1600, floor: '#D7C9B4', trim: '#5B7BD6',
    zones: [{ x: 0, w: 800, name: 'Sunlit courtyard', wall: '#F5F0E7' }, { x: 800, w: 800, name: 'Family sitting room', wall: '#E8F4FF' }],
    spots: [
      { id: 'exit', x: 90, art: 'door', icon: '🚪', label: 'Return to Garden Heights', do: 'exit' },
      { id: 'courtyard', x: 440, art: 'emoji', big: '🌿', icon: '🌿', label: 'Rest in the courtyard', do: 'view', say: 'A shady courtyard with flowers and a fountain. The family welcomes visitors kindly.' },
      { id: 'tea', x: 1120, art: 'table', icon: '☕', label: 'Share a cup of tea', do: 'view', say: 'A warm cup of tea and a friendly conversation make a lovely welcome.' },
    ],
  },
  councilOffice: {
    name: 'Lahore Council Offices', icon: '🏢', map: 'lahore', door: 'dha_offices', music: 'lahoreIn', style: 'lahore', width: 1600, floor: '#9DAAB8', trim: '#355B78',
    zones: [{ x: 0, w: 800, name: 'Public information desk', wall: '#EAF1F6' }, { x: 800, w: 800, name: 'Community records room', wall: '#F3EFE6' }],
    spots: [
      { id: 'exit', x: 90, art: 'door', icon: '🚪', label: 'Return to Garden Heights', do: 'exit' },
      { id: 'notice', x: 520, art: 'poster', icon: '📋', label: 'Read the public noticeboard', do: 'view', say: 'Council plans and spending summaries are posted here for everyone to read.' },
      { id: 'records', x: 1120, art: 'book', icon: '🧾', label: 'Learn about fair record checks', do: 'view', say: 'Public records are checked by trained reviewers. A question is not proof, and everyone gets a fair hearing.' },
    ],
  },
  justiceCentre: {
    name: 'Justice & Community Centre', icon: '⚖️', map: 'lahore', door: 'justice', music: 'lahoreIn', style: 'lahore', width: 1800, floor: '#BCC6CC', trim: '#355B78',
    zones: [{ x: 0, w: 900, name: 'Welcome & support desk', wall: '#EAF1F6' }, { x: 900, w: 900, name: 'Restorative meeting room', wall: '#F2ECE2' }],
    spots: [
      { id: 'exit', x: 90, art: 'door', icon: '🚪', label: 'Return to the city', do: 'exit' },
      { id: 'counsellor', x: 480, art: 'npc', npc: 'counsellor', icon: '💬', label: 'Talk with Counsellor Sana', do: 'talk' },
      { id: 'support', x: 1120, art: 'sofa', icon: '🫶', label: 'Learn about making amends', do: 'view', say: 'People can repair harm by telling the truth, returning what was taken, apologising, and agreeing on a safe way forward.' },
      { id: 'visit', x: 1510, art: 'table', icon: '👋', label: 'Family and community visit room', do: 'view', say: 'A calm room for family visits and conversations with trained helpers.' },
    ],
  },
};