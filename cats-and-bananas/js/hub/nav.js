// Label for a "go back" button, depending on where a game was started from.
export function backLabel(from, prefix = '') {
  if (from === 'title') return `🏠 ${prefix}${prefix ? 'menu' : 'Menu'}`;
  if (from === 'hub') return `🏝️ ${prefix}${prefix ? 'island' : 'Island'}`;
  return `🗺️ ${prefix}${prefix ? 'map' : 'Map'}`;
}
