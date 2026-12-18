// 📺 Ads (iOS app only, via the AdMob Capacitor plugin). Kind rules:
//  • never on the website, never on 🐣 Little profiles, never during play;
//  • non-personalised, family-rated ads only (no tracking, no tracking prompt);
//  • a full-screen ad only at a calm moment: when a game is over and you tap a button on the
//    results card, or coming back to the island / town after a game. Never in the first few
//    minutes and never more than once every few minutes;
//  • optional videos, always your choice: "📺 +200" coins (next to your coins and in the shop),
//    "📺 Double your coins" and "📺 Keep going" on results cards, and the 🎟️ Ticket Jar at Sky Port.
//    Each kind has its own daily limit.
import { ADS } from './AdsConfig.js';
import { Save } from './Save.js';
import { Audio } from './Audio.js';

const ad = () => window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.AdMob;
const CALM = new Set(['hub', 'town', 'map', 'interior']);                   // places an ad may show
const NOT_GAMES = new Set(['title', 'select', 'customise', 'name', 'hub', 'town', 'interior', 'house', 'studio', 'map', 'story']);
const started = Date.now();
let ready = false, lastShown = 0, interReady = false, rewardReady = false, busy = false;

// 🧪 Parents › "Test ads": Google's sample ads (always available, safe to tap) to check the setup
const testMode = () => { try { return localStorage.getItem('cb_adtest') === '1'; } catch { return false; } };
const testing = () => !ADS.live || testMode();
const opts = id => ({ adId: id, isTesting: testing(), npa: true });
const why = { inter: '', reward: '' };   // the last reason an ad did not load (shown to parents)
const msg = e => String(e?.message || e?.errorMessage || e?.code || e || 'unknown').slice(0, 140);
const little = () => Save.data?.ageMode === 'little';
const dayKey = () => new Date().toDateString();
const state = () => { const s = (Save.data.ads ||= { day: '', n: 0 }); if (s.day !== dayKey()) { s.day = dayKey(); s.n = 0; s.t = 0; } s.t ||= 0; return s; };
const capOf = kind => (kind === 'ticket' ? ADS.ticketPerDay : ADS.rewardPerDay);
const usedOf = kind => (kind === 'ticket' ? state().t : state().n);
function pauseSound() { try { Audio.raw()?.ctx.suspend(); } catch { /* */ } }
function resumeSound() { try { Audio.raw()?.ctx.resume(); } catch { /* */ } }
// while an ad covers the screen the game stands still and is silent
let game = null;
function hold(on) { if (on) pauseSound(); else resumeSound(); if (game) game.paused = on; }
// the plugin's show…() answers as soon as the ad opens: wait for the player to close it
// (or for it to fail), with a safety timeout so the game can never stay frozen
function closed(events, ms = 120000) {
  return new Promise(res => {
    const hs = []; let done = false;
    const fin = () => { if (done) return; done = true; clearTimeout(t); hs.forEach(h => { try { h?.remove?.(); } catch { /* */ } }); res(); };
    const t = setTimeout(fin, ms);
    for (const e of events) {
      try { Promise.resolve(ad().addListener(e, fin)).then(h => { if (done) { try { h?.remove?.(); } catch { /* */ } } else hs.push(h); }).catch(() => {}); } catch { /* */ }
    }
  });
}

async function loadInter() { try { await ad().prepareInterstitial(opts(ADS.interstitial)); interReady = true; why.inter = ''; } catch (e) { interReady = false; why.inter = msg(e); } }
async function showInter() {
  busy = true; interReady = false; hold(true);
  const shut = closed(['interstitialAdDismissed', 'interstitialAdFailedToShow']);
  try { await ad().showInterstitial(); await shut; lastShown = Date.now(); } catch { /* not shown */ }
  hold(false); busy = false; loadInter();
}
async function loadReward() { try { await ad().prepareRewardVideoAd(opts(ADS.rewarded)); rewardReady = true; why.reward = ''; } catch (e) { rewardReady = false; why.reward = msg(e); } }

export const Ads = {
  // the iOS app may show ads; the web version never does
  get inApp() { return !!ad(); },
  // for the parents' corner: test mode, and what happened with loading
  get testMode() { return testMode(); },
  setTestMode(on) { try { localStorage.setItem('cb_adtest', on ? '1' : '0'); } catch { /* blocked */ } rewardReady = interReady = false; if (ready) { loadInter(); loadReward(); } },
  status() { return { ready, video: rewardReady, full: interReady, why: { ...why } }; },
  reload() { if (ready && !busy) { if (!rewardReady) loadReward(); if (!interReady) loadInter(); } },
  get available() { return !!ad() && ready; },
  get canReward() { return this.can('coins'); },
  get rewardsLeft() { return this.left('coins'); },
  // may this profile ever see a "📺" button? (the iOS app, not Little, not used up today)
  offer(kind = 'coins') { return this.inApp && !little() && this.left(kind) > 0; },
  can(kind = 'coins') { return this.available && !little() && rewardReady && this.left(kind) > 0; },
  left(kind = 'coins') { return Save.data ? Math.max(0, capOf(kind) - usedOf(kind)) : 0; },

  async init(g) {
    game = g || game;
    const A = ad(); if (!A) return;
    try {
      // players may be children: unless this profile is 🔥 Pro (12+), tell Google so it serves only
      // child-safe, non-tracking ads (COPPA in the US, the Children's Code in the UK / EU)
      // the whole app is made for children, so every profile is tagged as child-directed
      const kid = true;
      await A.initialize({ initializeForTesting: testing(), maxAdContentRating: 'General', tagForChildDirectedTreatment: kid, tagForUnderAgeOfConsent: kid });
      // EU / UK: Google's consent form, shown only where the law needs it
      try {
        const c = await A.requestConsentInfo();
        if (c.isConsentFormAvailable && c.status === 'REQUIRED') await A.showConsentForm();
      } catch { /* no consent form: ads still load as limited ads */ }
      ready = true;
      loadInter(); loadReward();
      // if loading failed (no internet, no ad to show), quietly try again now and then
      setInterval(() => { if (!interReady && !busy) loadInter(); if (!rewardReady && !busy) loadReward(); }, 90000);
    } catch (e) { ready = false; why.reward = why.inter = 'start: ' + msg(e); }
  },

  // main.js calls this after every scene change
  async afterScene(from, to) {
    if (!this.available || busy || little() || !interReady) return;
    if (!CALM.has(to) || !from || NOT_GAMES.has(from)) return;
    const now = Date.now();
    if (now - started < ADS.warmupMin * 60000 || now - lastShown < ADS.gapMin * 60000) return;
    await showInter();
  },

  // 🏁 a game just ended (game over / results card): a full-screen ad may show, with the same
  // calm rules as afterScene (not in the first minutes, not too often, never for Little)
  async atBreak() {
    if (!this.available || busy || little() || !interReady) return false;
    const now = Date.now();
    if (now - started < ADS.warmupMin * 60000 || now - lastShown < ADS.gapMin * 60000) return false;
    await showInter();
    return true;
  },

  // optional: watch a video, get a reward. kind = 'coins' (also double / keep going) or 'ticket'.
  // onReward(ADS.rewardCoins) is called only if the video was watched to the end.
  async watch(kind, onReward) {
    if (!this.can(kind) || busy) return false;
    busy = true; rewardReady = false; hold(true);
    let got = false;
    const shut = closed(['onRewardedVideoAdDismissed', 'onRewardedVideoAdFailedToShow']);
    // resolves with the reward (maybe while the video is still open); rejects if closed early or failed
    try { const r = await ad().showRewardVideoAd(); got = !!r; } catch { /* closed early or failed */ }
    if (got) await shut;
    hold(false); busy = false; lastShown = Date.now(); loadReward();
    if (got) { const s = state(); if (kind === 'ticket') s.t++; else s.n++; Save.write(); onReward?.(ADS.rewardCoins); }
    return got;
  },
  watchForCoins(onReward) { return this.watch('coins', onReward); },

  // Settings ▸ "Ad privacy choices" (Google requires this where its consent form applies)
  async privacyChoices() { try { await ad()?.showPrivacyOptionsForm(); } catch { /* */ } },
};
