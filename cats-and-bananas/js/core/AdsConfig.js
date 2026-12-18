// 📺 AdMob settings. Until you paste your own ids here (and the app id in ios/App/App/Info.plist,
// key GADApplicationIdentifier), Google's public TEST ids are used and only test ads show.
// Get your ids at admob.google.com → Apps → Add app (iOS) → Ad units (Interstitial + Rewarded).
export const ADS = {
  live: false,                                              // set true once the real ids below are filled in
  interstitial: 'ca-app-pub-3940256099942544/4411468910',  // Google test interstitial
  rewarded: 'ca-app-pub-3940256099942544/1712485313',      // Google test rewarded
  rewardCoins: 50,          // coins for watching a rewarded ad
  rewardPerDay: 5,          // most rewarded ads per day
  warmupMin: 3,             // no full-screen ad in the first minutes of a session
  gapMin: 4,                // at least this long between full-screen ads
};
