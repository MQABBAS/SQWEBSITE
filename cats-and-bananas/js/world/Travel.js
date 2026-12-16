// ✈️ Travel: what flights cost, and your trip while you're away. Pure (no DOM): tested in Node.
// Hopping between your own islands is cheap. A world city is a BIG trip: 🪙 10,000, and that
// already includes the flight home. Save up by playing any game!
import { startVisa } from './Visa.js';

// 🆓 For now world cities are FREE and open to everyone (no ticket price, no postcard needed,
// and the visa never runs out). Set this to false to bring back the 🪙 10,000 return tickets.
export const FREE_CITIES = true;
export const PRICE = { island: 50, place: 500, city: FREE_CITIES ? 0 : 10000 };

// island = one of your home islands; city = a World Tour city (Lahore, Paris…); place = everywhere else
export const kindOf = d => (d?.isle ? 'island' : d?.city ? 'city' : 'place');
export const price = d => PRICE[kindOf(d)];
export const canAfford = (coins, d) => coins >= price(d);
export const short = (coins, d) => Math.max(0, price(d) - coins);
export const fmt = n => Number(n).toLocaleString('en-GB');
export const priceLabel = d => (price(d) === 0 ? '🆓 Free!' : `🪙 ${fmt(price(d))}${kindOf(d) === 'city' ? ' return' : ''}`);

// pay for a ticket. state = { coins, ticket } (ticket = the unused paid ticket, if any)
// returns { ok, why, coins, ticket, refund }
export function buy(state, d) {
  const refund = state.ticket && !state.ticket.used ? state.ticket.paid : 0;   // changing flight gives the old ticket back
  const coins = state.coins + refund, cost = price(d);
  if (coins < cost) return { ok: false, why: `You need 🪙 ${fmt(cost - coins)} more. Earn coins in any game!`, coins: state.coins, ticket: state.ticket, refund: 0 };
  return { ok: true, why: '', coins: coins - cost, ticket: { dest: d.id, paid: cost, kind: kindOf(d), used: false }, refund };
}

// you land in a city: the trip starts (return already paid) and you get a visa on arrival
export function startTrip(d, now = Date.now()) {
  return { dest: d.id, name: d.name, flag: d.flag || d.icon, returnPaid: true, at: now, visa: startVisa(now) };
}
