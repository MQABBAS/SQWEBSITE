// 📺 AdMob settings. Until you paste your own ids here (and the app id in ios/App/App/Info.plist,
// key GADApplicationIdentifier), Google's public TEST ids are used and only test ads show.
// Get your ids at admob.google.com → Apps → Add app (iOS) → Ad units (Interstitial + Rewarded).
export const ADS = {
  live: true,                                              // real ads (your AdMob ids are below)
  interstitial: 'ca-app-pub-9640968036408077/2780853105',  // 📺 "Between games" (real)
  rewarded: 'ca-app-pub-9640968036408077/9757324997',      // 🎁 "Coins" (real)
  rewardCoins: 200,         // coins for watching a rewarded ad ("📺 +200" next to your coins, the shop)
  rewardPerDay: 6,          // most coin videos per day (free coins, double-your-coins, keep going): a bonus, not the main way to earn
  ticketPerDay: 10,         // most 🎟️ Ticket Jar videos per day (each adds Travel.JAR_AD to the jar)
  doubleMax: 300,           // "📺 Double your coins" adds at most this much
  warmupMin: 3,             // no full-screen ad in the first minutes of a session
  gapMin: 4,                // at least this long between full-screen ads (game over, or back on the island)
};
