import { CONFIG } from './config.js';
import { Game } from './core/Game.js';
import { Input } from './core/Input.js';
import { Save, SAVE_KEYS } from './core/Save.js';
import { Platform } from './platform/Platform.js';
import { Ads } from './core/Ads.js';
import { Reminders } from './core/Reminders.js';
import { petDef } from './core/Assets.js';
import { Audio } from './core/Audio.js';
import { loadData } from './core/Assets.js';
import { setKurtaSource } from './entities/Character.js';
import { bindTouchControls } from './ui/TouchControls.js';
import { applySettings } from './ui/Settings.js';
import { TitleScene } from './scenes/TitleScene.js';
import { CharacterSelectScene } from './scenes/CharacterSelectScene.js';
import { CustomiseScene } from './scenes/CustomiseScene.js';
import { NameScene } from './scenes/NameScene.js';
import { WorldMapScene } from './games/story/WorldMapScene.js';
import { LevelScene } from './games/story/LevelScene.js';
import { RewardScene } from './games/story/RewardScene.js';
import { EndingScene } from './games/story/EndingScene.js';
import { HomeScene } from './home/HomeScene.js';
import { StoryScene } from './games/story/StoryScene.js';
import { BuildScene } from './games/build/BuildScene.js';
import { RallyScene } from './games/rally/RallyScene.js';
import { HubScene } from './hub/HubScene.js';
import { World } from './hub/World.js';
import { onVisaEvents } from './hub/Phone.js';
import { toast } from './ui/Toast.js';
import { DashScene } from './games/dash/DashScene.js';
import { BlockPopScene } from './games/blockpop/BlockPopScene.js';
import { PartyScene } from './games/party/PartyScene.js';
import { ArcadeScene } from './games/arcade/ArcadeScene.js';
import { DoodleScene } from './games/doodle/DoodleScene.js';
import { GardenScene } from './games/garden/GardenScene.js';
import { BridgeScene } from './games/bridge/BridgeScene.js';
import { GuessScene } from './games/guess/GuessScene.js';
import { AirportScene } from './games/airport/AirportScene.js';
import { HangarScene } from './games/airport/HangarScene.js';
import { FlyScene } from './games/airport/FlyScene.js';
import { TowerScene } from './games/airport/TowerScene.js';
import { ObbyScene } from './games/obby/ObbyScene.js';
import { SquishyScene } from './games/squishy/SquishyScene.js';
import { StablesScene } from './games/stables/StablesScene.js';
import { VetScene } from './games/vet/VetScene.js';
import { BakeryScene } from './games/bakery/BakeryScene.js';
import { SalonScene } from './games/salon/SalonScene.js';
import { DinoScene } from './games/dino/DinoScene.js';
import { RescueScene } from './games/rescue/RescueScene.js';
import { KartsScene } from './games/karts/KartsScene.js';
import { FishingScene } from './games/fishing/FishingScene.js';
import { ArtStudioScene } from './games/artstudio/ArtStudioScene.js';
import { WorldScene } from './world/WorldScene.js';
import { InteriorScene } from './world/InteriorScene.js';
import { StudioScene } from './scenes/StudioScene.js';
import { ChaiScene } from './games/lahore/ChaiScene.js';
import { JalebiScene } from './games/lahore/JalebiScene.js';
import { KiteScene } from './games/lahore/KiteScene.js';
import { TruckArtScene } from './games/lahore/TruckArtScene.js';
import { CricketScene } from './games/lahore/CricketScene.js';
import { MuseumScene } from './games/lahore/MuseumScene.js';
import { FountainScene } from './games/lahore/FountainScene.js';
import { ZooScene } from './games/lahore/ZooScene.js';
import { BargainScene } from './games/lahore/BargainScene.js';
import { MetroScene } from './games/lahore/MetroScene.js';
import { TongaScene } from './games/lahore/TongaScene.js';
import { BoatScene } from './games/lahore/BoatScene.js';
import { CookScene } from './games/lahore/CookScene.js';
import { TailorScene } from './games/lahore/TailorScene.js';
import { PaintScene } from './games/lahore/PaintScene.js';
import { KheerScene, MarblesScene, RickshawScene } from './games/lahore/FamilyScenes.js';
import { KabaddiScene, PoloScene, GilliScene } from './games/lahore/SportScenes.js';
import { LanternScene } from './games/lahore/LanternScene.js';
import { FunParkScene, HockeyScene, GarlandScene } from './games/lahore/ParkScenes.js';
import { SchoolScene, TalentScene, MirrorScene } from './games/lahore/SchoolScenes.js';
import { SearchScene, ChaseScene, InterviewScene } from './games/lahore/CaseScenes.js';
import { TrafficScene, PipesScene, DanceScene, SignScene, VotesScene, PlantScene, MarketScene } from './games/lahore/CivicScenes.js';
import { Nav } from './hub/nav.js';
import { initAdOffers } from './ui/AdOffers.js';
import './core/Music.js';

// Older browsers: tiny roundRect fallback
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const rad = Array.isArray(r) ? r[0] : r || 0;
    this.moveTo(x + rad, y);
    this.arcTo(x + w, y, x + w, y + h, rad);
    this.arcTo(x + w, y + h, x, y + h, rad);
    this.arcTo(x, y + h, x, y, rad);
    this.arcTo(x, y, x + w, y, rad);
    this.closePath();
  };
}

async function start() {
  await Platform.init([...SAVE_KEYS, 'cb_reminders']);
  Save.load();
  await loadData();
  setKurtaSource(() => Save.data?.games?.lahore?.outfit);
  const game = new Game(document.getElementById('game'));
  game.register({
    title: TitleScene,
    select: CharacterSelectScene,
    customise: CustomiseScene,
    name: NameScene,
    map: WorldMapScene,
    level: LevelScene,
    reward: RewardScene,
    ending: EndingScene,
    house: HomeScene,
    story: StoryScene,
    build: BuildScene,
    rally: RallyScene,
    hub: HubScene,
    dash: DashScene,
    blockpop: BlockPopScene,
    party: PartyScene,
    arcade: ArcadeScene,
    doodle: DoodleScene,
    garden: GardenScene,
    bridge: BridgeScene,
    guess: GuessScene,
    airport: AirportScene,
    hangar: HangarScene,
    fly: FlyScene,
    tower: TowerScene,
    obby: ObbyScene,
    squishy: SquishyScene,
    stables: StablesScene,
    vet: VetScene,
    bakery: BakeryScene,
    salon: SalonScene,
    dino: DinoScene,
    rescue: RescueScene,
    karts: KartsScene,
    fishing: FishingScene,
    artstudio: ArtStudioScene,
    town: WorldScene,
    interior: InteriorScene,
    studio: StudioScene,
    chai: ChaiScene,
    jalebi: JalebiScene,
    kite: KiteScene,
    truckart: TruckArtScene,
    cricket: CricketScene,
    museum: MuseumScene, fountains: FountainScene, zoo: ZooScene, bargain: BargainScene, metro: MetroScene, tonga: TongaScene, boats: BoatScene,
    cook: CookScene, tailor: TailorScene, paint: PaintScene, kheer: KheerScene, marbles: MarblesScene, fixride: RickshawScene,
    kabaddi: KabaddiScene, polo: PoloScene, gilli: GilliScene, lantern: LanternScene,
    funpark: FunParkScene, hockey: HockeyScene, garland: GarlandScene, school: SchoolScene, talent: TalentScene, mirrors: MirrorScene,
    search: SearchScene, chase: ChaseScene, interview: InterviewScene, traffic: TrafficScene, pipes: PipesScene, dance: DanceScene, sign: SignScene, votes: VotesScene, plant: PlantScene, market: MarketScene,
  });
  // 🚶 while you explore the town, games that go "back to the island" come back to the town
  game.redirect = (name, data) => {
    if (name !== 'hub' || Nav.origin !== 'town' || data?.stay) return null;
    const r = Nav.returnTo;
    return r ? [r.scene, r.data] : ['town', { quiet: true, map: Nav.map || 'banana' }];
  };
  Input.init(game);
  bindTouchControls();
  applySettings();
  addEventListener('pointerdown', () => Audio.unlock());
  addEventListener('keydown', () => Audio.unlock());
  // 📺 a calm-moment ad (iOS app only) when coming back to the island / town after a game
  const goRaw = game.go.bind(game);
  game.go = async (name, data) => { const from = game.scene?.name; await goRaw(name, data); Ads.afterScene(from, game.scene?.name); };
  Ads.init(game); initAdOffers();
  // 🔔 friendly reminders (iOS app only, off until a grown-up turns them on)
  Reminders.names = () => ({ who: Save.data?.hero?.name, pet: petDef(Save.data?.pets?.active)?.name });
  Reminders.init();
  window.CB = { game, Save, Input, CONFIG, Platform }; // handy for debugging in the console
  game.start();
  // ⏱️ play-time minutes for the parents' gentle break reminder
  setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    onVisaEvents(game, World.tickTrip(1));
    if (World.tick()) toast(`🐾 ${Save.data.pets?.active ? 'Your pet is' : 'Everyone is'} getting sleepy… time for a little break?`, 'gold');
  }, 60000);
  await document.fonts?.ready;
  // 🔗 links from the game's web pages: index.html?play=garden opens that game straight away
  // (players who haven't made a hero yet start at the title screen as usual)
  const play = new URLSearchParams(location.search).get('play');
  const PLAYABLE = ['map', 'rally', 'build', 'dash', 'blockpop', 'party', 'arcade', 'doodle', 'garden', 'bridge', 'guess', 'obby', 'squishy', 'stables', 'vet', 'bakery', 'salon', 'dino', 'rescue', 'karts', 'fishing', 'artstudio', 'airport', 'hangar', 'fly', 'tower', 'town', 'house', 'hub'];
  if (play && PLAYABLE.includes(play) && Save.data?.hero) await game.go(play, { from: 'hub' });
  else await game.go('title');
}

start().catch(err => {
  console.error(err);
  document.body.insertAdjacentHTML('beforeend', `<div style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#FFF6E5;font:20px sans-serif;padding:20px;text-align:center">Oops! The game could not start.<br>Open it through a web server (not file://).<br><small>${err.message}</small></div>`);
});
