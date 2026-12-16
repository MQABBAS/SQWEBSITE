// 👫 Townsfolk rules: everyone has a day plan (home → work → café → park…). Pure functions.
export const NPC_RULES = { wanderEvery: 120, wanderR: 46 };   // ticks between little strolls, how far

export const hourOf = clock => Math.floor(clock / 60) % 24;

// where someone wants to be at this hour: the last entry in their day plan that has started
export function placeFor(def, hour) {
  const day = def.day || [[0, 'plaza']];
  let at = day[0][1];
  for (const [h, place] of day) if (hour >= h) at = place;
  return at;
}

export function clockLabel(clock) {
  const h = hourOf(clock), m = Math.floor(clock % 60);
  return `${(h % 12) || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}
// 0 = midnight dark, 1 = full day (smooth dawn and dusk)
export function daylight(clock) {
  const h = clock / 60;
  if (h < 5 || h > 21) return 0;
  if (h < 7) return (h - 5) / 2;
  if (h > 19) return (21 - h) / 2;
  return 1;
}
