// 🏠 Side-view rooms. Each spot is something you can walk up to and use.
// do: exit | game (scene) | studio | wardrobe | pets | feed | decorate | shop | snack | passport | news
export const ROOMS = {
  home: {
    name: 'My Home', icon: '🏠', music: 'home', width: 2500, wall: '#FFE9F1', floor: '#D9A86C', trim: '#FF8FB1',
    zones: [
      { x: 0, w: 520, name: 'Hallway & pet corner', wall: '#FFF4D6' },
      { x: 520, w: 520, name: 'Bedroom', wall: '#E3F1FF' },
      { x: 1040, w: 860, name: 'Games room', wall: '#F0E6FF' },
      { x: 1900, w: 600, name: 'Art studio & garden', wall: '#E8FFE3' },
    ],
    spots: [
      { id: 'exit', x: 90, art: 'door', icon: '🚪', label: 'Go outside', do: 'exit' },
      { id: 'petbowl', x: 300, art: 'bowl', icon: '🥣', label: 'Feed your pet', do: 'feed' },
      { id: 'petbed', x: 420, art: 'petbed', icon: '🐾', label: 'Pet Den', do: 'pets' },
      { id: 'bed', x: 640, art: 'bed', icon: '🛏️', label: 'Nap (skip to morning)', do: 'nap' },
      { id: 'wardrobe', x: 820, art: 'wardrobe', icon: '👕', label: 'Wardrobe', do: 'wardrobe' },
      { id: 'mirror', x: 960, art: 'mirror', icon: '🪞', label: 'Character Studio (your crew)', do: 'studio' },
      { id: 'sofa', x: 1140, art: 'sofa', icon: '🛋️', label: 'Decorate your house', do: 'decorate' },
      { id: 'blockpop', x: 1320, art: 'cabinet', color: '#C9A7FF', icon: '🧩', label: 'Play Block Pop', do: 'game', game: 'blockpop' },
      { id: 'arcade', x: 1480, art: 'cabinet', color: '#7FE3D3', icon: '🕹️', label: 'Play the Arcade', do: 'game', game: 'arcade' },
      { id: 'party', x: 1650, art: 'table', icon: '🎉', label: 'Party Pack (1–4 players)', do: 'game', game: 'party' },
      { id: 'guess', x: 1810, art: 'easel', color: '#FF8FB1', icon: '🖍️', label: 'Draw & Guess party', do: 'game', game: 'guess' },
      { id: 'doodle', x: 2020, art: 'easel', color: '#FFE08A', icon: '🎨', label: 'Doodle Lab', do: 'game', game: 'doodle' },
      { id: 'garden', x: 2360, art: 'gardendoor', icon: '🌱', label: 'Banana Garden', do: 'game', game: 'garden' },
    ],
  },
  cafe: {
    name: 'Banana Café', icon: '☕', music: 'home', width: 1200, wall: '#FFF4D6', floor: '#B98A5A', trim: '#FF8FB1',
    zones: [{ x: 0, w: 1200, name: 'Banana Café', wall: '#FFF4D6' }],
    spots: [
      { id: 'exit', x: 90, art: 'door', icon: '🚪', label: 'Go outside', do: 'exit' },
      { id: 'counter', x: 520, art: 'counter', icon: '🍌', label: 'Banana bread (🪙 5)', do: 'snack' },
      { id: 'tv', x: 820, art: 'tv', icon: '📺', label: 'Banana News on TV', do: 'news' },
      { id: 'table', x: 1040, art: 'table', icon: '☕', label: 'Sit and relax', do: 'sit' },
    ],
  },
  hall: {
    name: 'Town Hall', icon: '🏛️', music: 'home', width: 1200, wall: '#F7EFD9', floor: '#9C7A54', trim: '#6B5BD6',
    zones: [{ x: 0, w: 1200, name: 'Town Hall', wall: '#F7EFD9' }],
    spots: [
      { id: 'exit', x: 90, art: 'door', icon: '🚪', label: 'Go outside', do: 'exit' },
      { id: 'desk', x: 480, art: 'desk', icon: '🛂', label: 'Passport desk', do: 'passport' },
      { id: 'board', x: 800, art: 'board', icon: '📋', label: 'Help board (quests)', do: 'board' },
      { id: 'portrait', x: 1060, art: 'portrait', icon: '🖼️', label: 'Mayor Mango’s portrait', do: 'look' },
    ],
  },
};
