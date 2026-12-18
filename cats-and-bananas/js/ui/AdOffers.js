// 📺 Every place a player can CHOOSE to watch a short video (iOS app only; never on the website,
// never on 🐣 Little profiles). The rules (daily limits, kid-safe ads) live in core/Ads.js.
//  • "📺 +200" chip next to your coins, everywhere coins are shown
//  • "Need more coins?" when something costs more than you have
//  • results cards: "📺 Double your coins" and "📺 Keep going" (once a run), and a calm
//    full-screen ad may show when you leave the card (game over)
//  • the 🎟️ Ticket Jar at Sky Port check-in and in 📱 Phone ▸ Map (each video adds 🪙 500)
import { Ads } from '../core/Ads.js';
import { ADS } from '../core/AdsConfig.js';
import { Audio } from '../core/Audio.js';
import { Save } from '../core/Save.js';
import { Events } from '../core/EventBus.js';
import { Economy } from '../systems/EconomySystem.js';
import { JAR_AD, PRICE, fmt } from '../world/Travel.js';
import { UI, el, esc } from './UIManager.js';
import { toast } from './Toast.js';

const sorry = () => { Audio.sfx('oops'); toast('📺 No video is ready right now. Try again in a minute!'); };
// the player closed the video before the end (that's always allowed): no reward, no fuss
const early = () => toast('📺 The video was closed early, so no reward this time. That\'s OK!');

// ---------- 🪙 the "📺 +200" chip ----------
export const adChip = () => (Ads.offer('coins') ? `<button class="pill ad-chip" data-adcoins title="Watch a short video for free coins">📺 +${ADS.rewardCoins}</button>` : '');
// a coin counter with its ad chip; data-coins keeps it up to date by itself
export const coinPill = (cls = '') => `<span class="pill ${cls}" data-coins>🪙 ${Save.data.coins}</span>${adChip()}`;

export function refreshChips() { for (const c of document.querySelectorAll('.ad-chip')) c.hidden = !Ads.offer('coins'); }

export async function watchForCoins(btn) {
  if (!Ads.can('coins')) { sorry(); return false; }
  if (btn) btn.disabled = true;
  const ok = await Ads.watch('coins', n => { Economy.add(n); Audio.sfx('coin'); toast(`📺 Thanks for watching! +🪙 ${n}`, 'gold'); });
  if (btn) btn.disabled = false;
  if (!ok) early();
  refreshChips();
  return ok;
}

let wired = false;
export function initAdOffers() {
  if (wired) return; wired = true;
  // one handler for every chip, in front of the scene's own clicks
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-adcoins]'); if (!b) return;
    e.stopPropagation(); e.preventDefault();
    watchForCoins(b);
  }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-jar]'); if (!b || b.disabled) return;
    e.stopPropagation(); e.preventDefault();
    watchForJar(b);
  }, true);
  Events.on('coins:changed', n => { for (const c of document.querySelectorAll('[data-coins]')) c.textContent = `🪙 ${n}`; });
}

// ---------- "Need more coins?" ----------
// shows a friendly card when something is too dear. Returns false if there are no videos to offer.
export function needCoins(short, what = 'that') {
  if (!Ads.offer('coins') || short <= 0) return false;
  const n = Math.ceil(short / ADS.rewardCoins);
  const node = el(`<div class="screen overlay"><div class="panel center ad-need">
    <h2>🪙 Need more coins?</h2>
    <p>You need <b>🪙 ${fmt(short)}</b> more for ${esc(what)}.</p>
    <p class="muted">Play any game to earn coins, or watch a short video for <b>🪙 ${ADS.rewardCoins}</b>${n > 1 ? ` (about ${n} videos)` : ''}. ${Ads.left('coins')} left today.</p>
    <div class="row"><button class="btn green" data-w>📺 Watch a video</button><button class="btn ghost" data-x>Not now</button></div>
  </div></div>`);
  node.addEventListener('click', async e => {
    if (e.target.closest('[data-x]')) { Audio.sfx('boop'); UI.close(node); return; }
    const b = e.target.closest('[data-w]'); if (!b) return;
    const ok = await watchForCoins(b);
    if (ok) UI.close(node);
  });
  UI.overlay(node);
  return true;
}

// ---------- 🏁 results cards ----------
// node = the results overlay (its buttons use data-a). opts:
//   coins  : coins earned this run (offers "📺 Double your coins")
//   revive : { label, go } offers one "📺 Keep going" (go() continues the run)
//   sel    : what the card's own buttons look like (default [data-a])
//   breakAd: false = no full-screen ad when leaving (e.g. in the middle of a mission)
export function resultsOffers(node, { coins = 0, revive = null, sel = '[data-a]', breakAd = true } = {}) {
  if (breakAd) node.addEventListener('click', e => { if (e.target.closest(sel)) Ads.atBreak(); });   // leaving the card: game over break
  const panel = node.querySelector('.panel'); if (!panel) return;
  const dbl = Math.min(ADS.doubleMax, Math.max(0, Math.round(coins)));
  const bits = [];
  if (revive && Ads.offer('coins')) bits.push(`<button class="btn ad-btn" data-ad="revive">📺 ${esc(revive.label || 'Keep going!')}</button>`);
  if (dbl > 0 && Ads.offer('coins')) bits.push(`<button class="btn ad-btn" data-ad="double">📺 Double your coins: +🪙 ${dbl}</button>`);
  if (!bits.length) return;
  const box = el(`<div class="ad-offers">${bits.join('')}<small>Optional short videos · ${Ads.left('coins')} left today</small></div>`);
  const rows = panel.querySelectorAll('.row'); const last = rows[rows.length - 1];
  if (last) panel.insertBefore(box, last); else panel.appendChild(box);
  box.addEventListener('click', async e => {
    const b = e.target.closest('[data-ad]'); if (!b || b.disabled) return;
    e.stopPropagation();
    if (!Ads.can('coins')) return sorry();
    b.disabled = true;
    if (b.dataset.ad === 'double') {
      const ok = await Ads.watch('coins', () => { Economy.add(dbl); Audio.sfx('coin'); toast(`📺 Doubled! +🪙 ${dbl}`, 'gold'); });
      if (ok) b.remove(); else { b.disabled = false; early(); }
    } else {
      const ok = await Ads.watch('coins', () => {});
      if (ok) { UI.close(node); Audio.sfx('powerup'); revive.go(); } else { b.disabled = false; early(); }
    }
    if (!box.querySelector('[data-ad]')) box.remove();
  });
}

// ---------- 🎟️ the Ticket Jar (for world-city tickets only) ----------
export const jar = () => Save.data.ticketJar || 0;
// html for the jar card; `need` = how much more the ticket needs after coins (0 = can buy)
export function jarCard() {
  const j = jar(), price = PRICE.city;
  if (!price) return '';
  const pct = Math.min(100, (j + Save.data.coins) / price * 100), togo = Math.max(0, price - j - Save.data.coins);
  const ads = Math.ceil(togo / JAR_AD), offer = Ads.offer('ticket');
  return `<div class="ad-jar"><div class="ad-jar-top"><b>🎟️ Ticket Jar: 🪙 ${fmt(j)}</b><small>${togo ? `A world-city ticket is 🪙 ${fmt(price)}. Your coins + the jar: 🪙 ${fmt(togo)} to go${offer ? ` (or ${ads} video${ads === 1 ? '' : 's'})` : ''}.` : '✅ You have enough for a world-city ticket!'}</small></div>
    <div class="ad-jar-bar"><div style="width:${pct}%"></div></div>
    ${offer && togo ? `<button class="btn small ad-btn" data-jar>📺 Watch a video: +🪙 ${JAR_AD} to the jar</button><small class="muted">${Ads.left('ticket')} jar videos left today. The jar only pays for city tickets.</small>` : ''}</div>`;
}
// the jar card in a box that refreshes itself: <div data-jarbox>…</div>
export const jarBox = () => (PRICE.city ? `<div data-jarbox>${jarCard()}</div>` : '');
async function watchForJar(b) {
  if (!Ads.can('ticket')) return sorry();
  b.disabled = true;
  const ok = await Ads.watch('ticket', () => { Save.data.ticketJar = jar() + JAR_AD; Save.write(); Audio.sfx('coin'); toast(`🎟️ +🪙 ${JAR_AD} in your Ticket Jar! (🪙 ${fmt(jar())})`, 'gold'); });
  b.disabled = false;
  if (!ok) early();
  if (ok) { for (const x of document.querySelectorAll('[data-jarbox]')) x.innerHTML = jarCard(); Events.emit('jar:changed', jar()); }
}
