// 🌦️ Weather: pure (no DOM), tested in Node. The sky changes every few real minutes and follows
// the real season: monsoon rain in July–September, summer heat in April–June, winter fog in
// November–February, and mostly clear springs. Every player sees the same weather at the same
// time (it comes from the clock, not from Math.random).
export const KINDS = ['clear', 'rain', 'fog', 'heat'];
export const ICON = { clear: '☀️', rain: '🌧️', fog: '🌫️', heat: '🥵' };
export const NAME = { clear: 'Clear', rain: 'Rain', fog: 'Fog', heat: 'Hot' };
export const BLOCK_MIN = 8;                     // real minutes each weather lasts (8 game hours)

export function season(month) {
  if (month >= 6 && month <= 8) return 'monsoon';
  if (month >= 3 && month <= 5) return 'summer';
  if (month >= 10 || month <= 1) return 'winter';
  return 'spring';
}
// weights for [clear, rain, fog, heat]
const WEIGHTS = {
  city: { monsoon: [3, 6, 0, 1], summer: [4, 1, 0, 5], winter: [5, 1, 4, 0], spring: [7, 2, 1, 0] },
  island: { monsoon: [5, 4, 0, 1], summer: [6, 1, 0, 3], winter: [6, 2, 2, 0], spring: [7, 2, 1, 0] },
};

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

// what the weather is on a map at a moment: { kind, season, block }
export function weatherAt(mapId, now = Date.now(), { city = mapId !== 'banana' } = {}) {
  const block = Math.floor(now / (BLOCK_MIN * 60000)), sea = season(new Date(now).getMonth());
  const w = WEIGHTS[city ? 'city' : 'island'][sea], total = w.reduce((a, b) => a + b, 0);
  let r = hash(`${mapId}:${block}`) * total, k = 0;
  while (r >= w[k]) { r -= w[k]; k++; }
  return { kind: KINDS[k], season: sea, block };
}

// how long until the weather may change (ms)
export const nextChange = (now = Date.now()) => BLOCK_MIN * 60000 - (now % (BLOCK_MIN * 60000));
