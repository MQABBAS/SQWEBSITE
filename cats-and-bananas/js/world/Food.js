// 🍢 Food and drink in the cities. Pure (no DOM): a list of dishes and drinks, how full each
// makes you, and the "Taste of Lahore" sticker book. Kids never get ill or pay twice for a sip.
export const FOODS = {
  // Food Street
  seekh: { name: 'Seekh kebab', icon: '🍢', price: 8, full: 25, where: ['food'], say: 'Smoky and juicy!' },
  tikka: { name: 'Chicken tikka', icon: '🍗', price: 9, full: 25, where: ['food'], say: 'Hot off the grill!' },
  naan: { name: 'Naan from the tandoor', icon: '🫓', price: 3, full: 15, where: ['food', 'ayesha'], say: 'Soft and fluffy!' },
  biryani: { name: 'Biryani', icon: '🍛', price: 10, full: 35, where: ['food', 'ayesha'], say: 'So many spices… mazaydar!' },
  golgappay: { name: 'Golgappay', icon: '🥟', price: 5, full: 10, where: ['food'], say: 'Crunch, splash, YUM!' },
  chaat: { name: 'Fruit chaat', icon: '🥗', price: 5, full: 12, where: ['food', 'ayesha'], say: 'Sweet, sour and tangy!' },
  lassi: { name: 'Mango lassi', icon: '🥭', price: 5, full: 10, drink: true, where: ['food'], say: 'Cold and creamy!' },
  sherbet: { name: 'Rose sherbet', icon: '🌹', price: 3, full: 5, drink: true, where: ['food', 'ayesha'], say: 'Pink and refreshing!' },
  limesoda: { name: 'Fresh lime soda', icon: '🍋', price: 3, full: 5, drink: true, where: ['food'], say: 'Fizzy!' },
  kulfi: { name: 'Kulfi', icon: '🍦', price: 4, full: 8, where: ['food'], say: 'Brrr, so cold!' },
  // the dhaba and sweet shop
  chai: { name: 'Doodh patti chai', icon: '☕', price: 2, full: 5, drink: true, where: ['dhaba', 'ayesha'], say: 'Milky and sweet. Perfect!' },
  paratha: { name: 'Aloo paratha', icon: '🥞', price: 4, full: 20, where: ['dhaba'], say: 'Buttery and warm!' },
  jalebi: { name: 'Jalebi', icon: '🍥', price: 3, full: 8, where: ['sweets'], say: 'Sticky and sweet!' },
  gulabjamun: { name: 'Gulab jamun', icon: '🟤', price: 4, full: 10, where: ['sweets', 'ayesha'], say: 'Soft syrupy balls!' },
  barfi: { name: 'Barfi', icon: '🟨', price: 3, full: 8, where: ['sweets'], say: 'Milky fudge!' },
  ladoo: { name: 'Ladoo', icon: '🟠', price: 3, full: 8, where: ['sweets'], say: 'Round and golden!' },
  kheer: { name: 'Kheer (Nani’s rice pudding)', icon: '🍮', price: 0, full: 15, where: ['ayesha'], say: 'Nani makes the best kheer!' },
  // only sometimes: Sunday breakfast, and mango season
  nihari: { name: 'Nihari (Sunday breakfast)', icon: '🥘', price: 8, full: 30, where: ['dhaba', 'food'], when: 'sunday', say: 'Slow-cooked all night. So warm!' },
  halwapuri: { name: 'Halwa puri (Sunday breakfast)', icon: '🫓', price: 6, full: 25, where: ['dhaba', 'food'], when: 'sunday', say: 'Puffy puri and sweet halwa!' },
  mango: { name: 'Chaunsa mango', icon: '🥭', price: 4, full: 10, where: ['food', 'ayesha'], when: 'mango', say: 'The sweetest mango in the world!' },
  paan: null,
};
delete FOODS.paan;   // never for kids
// 🎮 dishes you can make yourself (CookScene modes)
export const COOK = { golgappay: 'food', lassi: 'food', kulfi: 'food', chaat: 'food', paratha: 'dhaba' };
// is a dish on today? Sunday breakfast is Sunday before noon; mango season is May to August
export function onToday(f, d = new Date()) {
  if (f.when === 'sunday') return d.getDay() === 0 && d.getHours() < 12;
  if (f.when === 'mango') return d.getMonth() >= 4 && d.getMonth() <= 7;
  return true;
}
export const MENU_NAMES = { food: '🍢 Food Street', dhaba: '☕ Chacha Akram’s Dhaba', sweets: '🍥 Hafeez Sweets', ayesha: '🍽️ Family dinner', bangles: '💍 Bangle Stall' };
export const BANGLES = [
  { id: 'red', name: 'Red glass bangles', color: '#E25C5C', price: 6 }, { id: 'green', name: 'Green glass bangles', color: '#3FAE5A', price: 6 },
  { id: 'gold', name: 'Golden bangles', color: '#F2C14E', price: 10 }, { id: 'blue', name: 'Blue glass bangles', color: '#5BC0FF', price: 6 },
  { id: 'rainbow', name: 'Rainbow set', color: '#FF8FB1', price: 12 },
];
export const menu = (place, d = new Date()) => Object.entries(FOODS).filter(([, f]) => f.where.includes(place) && onToday(f, d)).map(([id, f]) => ({ id, ...f }));

// fullness goes 0..100 and comes down again, about 3 a minute (real minutes)
export function eat(state, id, now = 0) {
  const f = FOODS[id]; if (!f) return { ok: false, why: 'unknown' };
  digest(state, now);
  if (!f.drink && state.full >= 100) return { ok: false, why: 'full' };
  state.full = Math.min(110, state.full + f.full);
  const first = !state.tasted.includes(id);
  if (first) state.tasted.push(id);
  return { ok: true, first, stuffed: state.full >= 100, say: f.say };
}
export function digest(state, now) {
  if (state.fullAt != null && now > state.fullAt) state.full = Math.max(0, state.full - (now - state.fullAt) * 3);
  state.fullAt = now;
}
export const tastedCount = state => state.tasted.filter(id => FOODS[id]).length;
export const FOOD_COUNT = Object.keys(FOODS).length;
