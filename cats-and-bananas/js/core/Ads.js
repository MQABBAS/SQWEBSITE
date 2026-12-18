// 📺 Ads (iOS app only, via the AdMob Capacitor plugin). Kind rules:
//  • never on the website, never on 🐣 Little profiles, never during play;
//  • non-personalised, family-rated ads only (no tracking, no tracking prompt);
//  • a full-screen ad only at a calm moment: coming back to the island / town after a game,
//    not in the first few minutes and not more than once every few minutes;
//  • optional "watch an ad for coins", a few times a day.
import { ADS } from './AdsConfig.js';
import { Save } from './Save.js';
import { Audio } from './Audio.js';

const ad = () => window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.AdMob;
const CALM = new Set(['hub', 'town', 'map', 'interior']);                   // places an ad may show
const NOT_GAMES = new Set(['title', 'select', 'customise', 'name', 'hub', 'town', 'interior', 'house', 'studio', 'map', 'story']);
const started = Date.now();
let ready = false, lastShown = 0, interReady = false, rewardReady = false, busy = false;

const opts = id => ({ adId: id, isTesting: !ADS.live, npa: true });
const little = () => Save.data?.ageMode === 'little';
const dayKey = () => new Date().toDateString();
const state = () => { const s = (Save.data.ads ||= { day: '', n: 0 }); if (s.day !== dayKey()) { s.day = dayKey(); s.n = 0; } return s; };
function pauseSound() { try { Audio.raw()?.ctx.suspend(); } catch { /* */ } }
function resumeSound() { try { Audio.raw()?.ctx.resume(); } catch { /* */ } }

async function loadInter() { try { await ad().prepareInterstitial(opts(ADS.interstitial)); interReady = true; } catch { interReady = false; } }
async function loadReward() { try { await ad().prepareRewardVideoAd(opts(ADS.rewarded)); rewardReady = true; } catch { rewardReady = false; } }

export const Ads = {
  // the iOS app may show ads; the web version never does
  get inApp() { return !!ad(); },
  get available() { return !!ad() && ready; },
  get canReward() { return this.available && !little() && rewardReady && state().n < ADS.rewardPerDay; },
  get rewardsLeft() { return Math.max(0, ADS.rewardPerDay - state().n); },

  async init() {
    const A = ad(); if (!A) return;
    try {
      // players may be children: unless this profile is 🔥 Pro (12+), tell Google so it serves only
      // child-safe, non-tracking ads (COPPA in the US, the Children's Code in the UK / EU)
      const kid = Save.data?.ageMode !== 'pro';
      await A.initialize({ initializeForTesting: !ADS.live, maxAdContentRating: 'General', tagForChildDirectedTreatment: kid, tagForUnderAgeOfConsent: kid });
      // EU / UK: Google's consent form, shown only where the law needs it
      try {
        const c = await A.requestConsentInfo();
        if (c.isConsentFormAvailable && c.status === 'REQUIRED') await A.showConsentForm();
      } catch { /* no consent form: ads still load as limited ads */ }
      ready = true;
      loadInter(); loadReward();
    } catch { ready = false; }
  },

  // main.js calls this after every scene change
  async afterScene(from, to) {
    if (!this.available || busy || little() || !interReady) return;
    if (!CALM.has(to) || !from || NOT_GAMES.has(from)) return;
    const now = Date.now();
    if (now - started < ADS.warmupMin * 60000 || now - lastShown < ADS.gapMin * 60000) return;
    busy = true; interReady = false; pauseSound();
    try { await ad().showInterstitial(); lastShown = Date.now(); } catch { /* */ }
    resumeSound(); busy = false; loadInter();
  },

  // optional: watch an ad, get coins. onReward(coins) is called only if the ad was watched.
  async watchForCoins(onReward) {
    if (!this.canReward || busy) return false;
    busy = true; rewardReady = false; pauseSound();
    let got = false;
    try { const r = await ad().showRewardVideoAd(); got = !!r; } catch { /* closed early or failed */ }
    resumeSound(); busy = false; lastShown = Date.now(); loadReward();
    if (got) { state().n++; Save.write(); onReward?.(ADS.rewardCoins); }
    return got;
  },

  // Settings ▸ "Ad privacy choices" (Google requires this where its consent form applies)
  async privacyChoices() { try { await ad()?.showPrivacyOptionsForm(); } catch { /* */ } },
};
