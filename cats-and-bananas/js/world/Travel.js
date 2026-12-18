// ✈️ Travel: what flights cost, and your trip while you're away. Pure (no DOM): tested in Node.
// Hopping between your own islands is cheap. A world city is a BIG trip: 🪙 5,000, and that
// already includes the flight home. Save up by playing any game!
import { startVisa } from './Visa.js';

// 🎫 A world city is a BIG trip: 🪙 5,000 for a return ticket. Save up by playing, or (in the iOS
// app) fill the 🎟️ Ticket Jar by watching short videos: each one adds 🪙 500 to the jar, and the
// jar only pays for city tickets. Set FREE_CITIES to true to make cities free again.
export const FREE_CITIES = false;
// 🛂 the visa clock: while this is true, once you're in a city you can stay as long as you like
export const FREE_VISA = true;
export const PRICE = { island: 50, place: 500, city: FREE_CITIES ? 0 : 5000 };
export const JAR_AD = 500;   // each 📺 ticket video adds this much to the 🎟️ Ticket Jar

// island = one of your home islands; city = a World Tour city (Lahore, Paris…); place = everywhere else
export const kindOf = d => (d?.isle ? 'island' : d?.city ? 'city' : 'place');
export const price = d => PRICE[kindOf(d)];
export const canAfford = (coins, d) => coins >= price(d);
export const short = (coins, d) => Math.max(0, price(d) - coins);
export const fmt = n => Number(n).toLocaleString('en-GB');
export const priceLabel = d => (price(d) === 0 ? '🆓 Free!' : `🪙 ${fmt(price(d))}${kindOf(d) === 'city' ? ' return' : ''}`);

// what you can spend on this ticket: coins, plus the 🎟️ Ticket Jar for a city
export const spendable = (coins, jar, d) => coins + (kindOf(d) === 'city' ? (jar || 0) : 0);
// how many 📺 ticket videos would fill the gap
export const adsToGo = (coins, jar, d) => Math.ceil(short(spendable(coins, jar, d), d) / JAR_AD);

// pay for a ticket. state = { coins, jar, ticket } (ticket = the unused paid ticket, if any).
// A city ticket uses the 🎟️ Ticket Jar first, then coins. Changing flight puts the old ticket's
// coins back in your wallet and its jar part back in the jar.
// returns { ok, why, coins, jar, ticket, refund }
export function buy(state, d) {
  const old = state.ticket && !state.ticket.used ? state.ticket : null;
  const coins = state.coins + (old ? old.paid : 0), jar = (state.jar || 0) + (old ? old.jar || 0 : 0), cost = price(d);
  const useJar = kindOf(d) === 'city' ? Math.min(jar, cost) : 0;
  if (coins + useJar < cost) return { ok: false, why: `You need 🪙 ${fmt(cost - coins - useJar)} more. Earn coins in any game!`, coins: state.coins, jar: state.jar || 0, ticket: state.ticket, refund: 0 };
  const pay = cost - useJar;
  return { ok: true, why: '', coins: coins - pay, jar: jar - useJar, ticket: { dest: d.id, paid: pay, jar: useJar, kind: kindOf(d), used: false }, refund: old ? old.paid + (old.jar || 0) : 0 };
}

// you land in a city: the trip starts (return already paid) and you get a visa on arrival
export function startTrip(d, now = Date.now()) {
  return { dest: d.id, name: d.name, flag: d.flag || d.icon, returnPaid: true, at: now, visa: startVisa(now) };
}
