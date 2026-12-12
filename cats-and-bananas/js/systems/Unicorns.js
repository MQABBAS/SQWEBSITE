import { Save } from '../core/Save.js';

// 🦄 Unicorn friends. Three shy unicorns live in the magical places of the game.
// Find one, tap it, and it becomes your friend forever. A unicorn friend can WALK
// with you, let you RIDE it, or WAIT for you, and its magic can save you:
//   🌈 Rainbow Shield – blocks the alien's attacks
//   ✨ Horn Beam      – zaps Zorgax with a rainbow
//   💖 Healing Glow   – fills your tummy and water before you get too tired
//   🫧 Magic Rescue   – lifts you out of deep rivers and gets you up after a knock-down
//   🌟 Wish           – one wish per level: a shower of coins and full energy
export const UNICORNS = {
  sparkle: {
    id: 'sparkle', name: 'Sparkle', icon: '🌈', level: 2, x: 2150,
    where: 'Whispering Forest · Level 2',
    desc: 'A rainbow unicorn who lives in a secret forest glade. Brave and bouncy!',
    body: '#FFFFFF', mane: ['#FF6B8B', '#FFB347', '#FFE066', '#7CE8A3', '#5BC0EB', '#B79CFF'], horn: '#FFD86B', hoof: '#FFC233', eye: '#7B4BB0',
    fav: 'beam', favText: 'Super Horn Beam: hits Zorgax 3× as hard!',
    hello: "Neigh! ✨ You found me! I'm Sparkle. Only the kindest hearts can see unicorns, you know!",
  },
  coral: {
    id: 'coral', name: 'Coral', icon: '🐚', level: 3, x: 1770,
    where: 'Sunny Shore · Level 3',
    desc: 'A sea-unicorn with a seashell horn. Loves splashing in the waves.',
    body: '#FFF1F5', mane: ['#5BE0D0', '#7FD8FF', '#FF9FC6', '#FFC4A8', '#5BE0D0'], horn: '#FFB8A8', hoof: '#5BC0B0', eye: '#2E7D8C',
    fav: 'shield', favText: 'Super Rainbow Shield: recharges twice as fast!',
    hello: "Splish-splash, hello! 🐚 I'm Coral, the sea-unicorn. I was hoping someone friendly would come by!",
  },
  moonbeam: {
    id: 'moonbeam', name: 'Moonbeam', icon: '🌙', level: 4, x: 1290,
    where: 'Starlight Mountain · Level 4',
    desc: 'A starry unicorn who glows at night. Her mane is full of tiny stars.',
    body: '#EEE8FF', mane: ['#B79CFF', '#7B68D9', '#D8F3FF', '#FFF3A6', '#B79CFF'], horn: '#FFF3A6', hoof: '#B79CFF', eye: '#4B3BA0', stars: true,
    fav: 'heal', favText: 'Super Healing Glow: heals ALL the way, more often!',
    hello: "Hello, little star. 🌙 I'm Moonbeam. I watch over everyone on this mountain while they sleep.",
  },
};

export const UNICORN_POWERS = [
  { id: 'shield', icon: '🌈', name: 'Rainbow Shield', text: 'Blocks attacks from the alien.' },
  { id: 'beam', icon: '✨', name: 'Horn Beam', text: 'Zaps Zorgax with a rainbow.' },
  { id: 'heal', icon: '💖', name: 'Healing Glow', text: 'Fills your 🍌 and 💧 before you get sleepy.' },
  { id: 'rescue', icon: '🫧', name: 'Magic Rescue', text: 'Lifts you out of deep rivers and helps you up after the alien knocks you down.' },
  { id: 'ride', icon: '🏇', name: 'Gallop', text: 'Ride on its back: super fast and big jumps!' },
  { id: 'wish', icon: '🌟', name: 'Wish', text: 'One wish per level: coins and full energy.' },
];

export const Unicorns = {
  get s() { return Save.data.unicorns; },
  def(id) { return UNICORNS[id] || null; },
  isFriend(id) { return this.s.friends.includes(id); },
  get friends() { return this.s.friends.filter(id => UNICORNS[id]); },
  get any() { return this.friends.length > 0; },
  get companion() { return UNICORNS[this.s.active] && this.isFriend(this.s.active) ? this.s.active : null; },
  get mode() { return this.s.mode || 'home'; },       // walk | ride | home

  // the wild unicorn that lives in this level, if any
  forLevel(n) { return Object.values(UNICORNS).find(u => u.level === n) || null; },

  befriend(id) {
    if (!this.s.friends.includes(id)) this.s.friends.push(id);
    if (!Save.data.friends.includes(id)) Save.data.friends.push(id);
    Save.write();
  },

  // remember who walks with you, so they come along to the next level too
  setCompanion(id, mode) {
    this.s.active = id;
    this.s.mode = mode;
    Save.write();
  },
};
