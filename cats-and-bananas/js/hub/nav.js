// Where "back" goes. Games return to 'hub'; while you're exploring the walkable town
// (Nav.origin = 'town'), main.js sends that 'hub' back to the town instead, at the door you used.
export const Nav = { origin: 'hub' };

// Label for a "go back" button, depending on where a game was started from.
export function backLabel(from, prefix = '') {
  if (from === 'title') return `🏠 ${prefix}${prefix ? 'menu' : 'Menu'}`;
  if (from === 'doodle') return `🎨 ${prefix}Doodle Lab`;
  if (from === 'hub' && Nav.origin === 'town') return `🚶 ${prefix}${prefix ? 'town' : 'Town'}`;
  if (from === 'hub') return `🏝️ ${prefix}${prefix ? 'island' : 'Island'}`;
  return `🗺️ ${prefix}${prefix ? 'map' : 'Map'}`;
}
