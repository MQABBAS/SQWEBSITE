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
      { id: 'charpai', x: 950, art: 'charpai', icon: '🍵', label: 'Sit and order', do: 'food', menu: 'dhaba' },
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
      { id: 'fly', x: 980, art: 'gardendoor', icon: '🌳', label: 'Fly kites in the park (minigame)', do: 'play', game: 'kite' },
    ],
  },
  ayeshaHome: {
    name: 'Ayesha’s family home', icon: '🏡', map: 'lahore', door: 'ayesha', music: 'lahoreIn', style: 'lahore', width: 1700, floor: '#B9835B', trim: '#3FAE5A',
    zones: [{ x: 0, w: 900, name: 'Courtyard', wall: '#FFF4E0' }, { x: 900, w: 800, name: 'Family room', wall: '#F0E8FF' }],
    spots: [
      { id: 'exit', x: 90, art: 'door', icon: '🚪', label: 'Go outside', do: 'exit' },
      { id: 'nani', x: 330, art: 'npc', npc: 'nani', icon: '💬', label: 'Talk to Nani', do: 'talk' },
      { id: 'ali', x: 560, art: 'npc', npc: 'ali', icon: '🏏', label: 'Ali wants to play cricket', do: 'talk' },
      { id: 'dinner', x: 1020, art: 'dastar', icon: '🍽️', label: 'Family dinner (free!)', do: 'food', menu: 'ayesha', free: true },
      { id: 'ludo', x: 1300, art: 'table', icon: '🎲', label: 'Family games (Party Pack)', do: 'game', game: 'party' },
      { id: 'goat', x: 1560, art: 'goat', icon: '🐐', label: 'Pat Badal the goat', do: 'goat' },
    ],
  },
};
