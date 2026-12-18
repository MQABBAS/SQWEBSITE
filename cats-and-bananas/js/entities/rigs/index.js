// 🎨 Every kind of crew member. Each rig: draw(ctx, hero, {phase, moving, t, sleeping}) + ANCH.
import * as dog from './dog.js';
import * as bunny from './bunny.js';
import * as panda from './panda.js';
import * as fox from './fox.js';
import * as parrot from './parrot.js';
import * as person from './person.js';

export const RIGS = { dog, bunny, panda, fox, parrot, person };

// the Character Studio's list (cat and chicken are drawn by Character.js itself)
export const KINDS = [
  { type: 'cat', name: 'Cat', icon: '🐱', sound: 'meow', colors: { main: '#F4A340', second: '#B5651D', third: '#2E2A33' } },
  { type: 'chicken', name: 'Chicken Banana', icon: '🐔', sound: 'bawk', colors: { main: '#FFE066', second: '#fff', third: '#fff' } },
  { type: 'dog', name: 'Dog', icon: '🐶', sound: 'bark', colors: { main: '#C98B4F', second: '#7A4E2D', third: '#fff' } },
  { type: 'bunny', name: 'Bunny', icon: '🐰', price: 300, sound: 'boing', colors: { main: '#F4E9DD', second: '#FFB3C7', third: '#fff' } },
  { type: 'panda', name: 'Panda', icon: '🐼', price: 800, sound: 'snort', colors: { main: '#FFFFFF', second: '#2E2A33', third: '#FF8FB1' } },
  { type: 'fox', name: 'Fox', icon: '🦊', price: 500, sound: 'squawk', colors: { main: '#FF8A3D', second: '#FFFFFF', third: '#2E2A33' } },
  { type: 'parrot', name: 'Parrot', icon: '🦜', price: 1200, sound: 'squawk', colors: { main: '#3FBF6B', second: '#FF5E5E', third: '#FFD84D' } },
  { type: 'person', name: 'Person', icon: '🧒', sound: 'talk', colors: { main: '#FF8FB1', second: '#3B2F2F', third: '#2B5FAF' },
    look: { skin: '#E0AC69', hair: 'short', headwear: 'none', glasses: false, size: 'kid', wheelchair: false } },
];
export const kindOf = type => KINDS.find(k => k.type === type) || KINDS[0];
