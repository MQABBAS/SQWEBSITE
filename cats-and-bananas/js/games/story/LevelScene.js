import { chap } from './WorldMapScene.js';
import { backLabel } from '../../hub/nav.js';
import { CONFIG, FAST } from '../../config.js';
import { Scene } from '../../core/Scene.js';
import { Input, NO_INPUT } from '../../core/Input.js';
import { Events } from '../../core/EventBus.js';
import { Audio } from '../../core/Audio.js';
import { Save } from '../../core/Save.js';
import { Camera } from '../../core/Camera.js';
import { Data, loadLevel, petDef } from '../../core/Assets.js';
import { text } from '../../core/Renderer.js';
import { Player } from '../../entities/Player.js';
import { NPC } from '../../entities/NPC.js';
import { RIVALS, heroSound, heroIcon } from '../../entities/Character.js';
import { petFollower, buddyFollower } from '../../entities/Follower.js';
import { Particles } from '../../systems/ParticleSystem.js';
import { NeedsSystem } from '../../systems/NeedsSystem.js';
import { TaskSystem } from '../../systems/TaskSystem.js';
import { Dialogue } from '../../systems/DialogueSystem.js';
import { Powers } from '../../systems/PowerSystem.js';
import { Pets } from '../../systems/PetSystem.js';
import { StreetWorld } from './world/StreetWorld.js';
import { ForestWorld } from './world/ForestWorld.js';
import { BeachWorld } from './world/BeachWorld.js';
import { MountainWorld } from './world/MountainWorld.js';
import { LabWorld } from './world/LabWorld.js';
import { MoonWorld } from './world/MoonWorld.js';
import { BloopWorld } from './world/BloopWorld.js';
import { ShipWorld } from './world/ShipWorld.js';
import { CapsuleEscape } from './minigames/CapsuleEscape.js';
import { Race } from './minigames/Race.js';
import { FriendshipForm } from './minigames/FriendshipForm.js';
import { KiteRun } from './minigames/KiteRun.js';
import { TurtleEscort } from './minigames/TurtleEscort.js';
import { Surf } from './minigames/Surf.js';
import { StarCatch } from './minigames/StarCatch.js';
import { Stargaze } from './minigames/Stargaze.js';
import { Rescue } from './minigames/Rescue.js';
import { CureMaker } from './minigames/CureMaker.js';
import { AlienBattle } from './minigames/AlienBattle.js';
import { RocketFlight } from './minigames/RocketFlight.js';
import { GloomSwarm } from './minigames/GloomSwarm.js';
import { CrownBattle } from './minigames/CrownBattle.js';
import { BlockWorld } from './world/BlockWorld.js';
import { Builder } from '../../systems/Builder.js';
import { BLOCKS } from '../../systems/Blocks.js';
import { MineCart } from './minigames/MineCart.js';
import { BalloonFlight } from './minigames/BalloonFlight.js';
import { SandChase } from './minigames/SandChase.js';
import { GrumblockBattle } from './minigames/GrumblockBattle.js';
import { TeamBuild } from './minigames/TeamBuild.js';
import { AlienInvasion } from '../../systems/AlienInvasion.js';
import { Unicorn } from '../../entities/Unicorn.js';
import { UNICORNS, Unicorns } from '../../systems/Unicorns.js';
import { Economy } from '../../systems/EconomySystem.js';
import { openUnicornMenu } from '../../ui/UnicornMenu.js';
import { HUD } from '../../ui/HUD.js';
import { UI, el } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { openShop } from '../../ui/Shop.js';
import { openSettings } from '../../ui/Settings.js';
import { openPowerWheel } from '../../ui/PowerWheel.js';

// Each level JSON names its world and its minigames; everything else is shared.
const WORLDS = { street: StreetWorld, forest: ForestWorld, beach: BeachWorld, mountain: MountainWorld, lab: LabWorld, moon: MoonWorld, bloop: BloopWorld, ship: ShipWorld, block: BlockWorld };
const MINIGAMES = { capsule: CapsuleEscape, race: Race, form: FriendshipForm, kite: KiteRun, turtles: TurtleEscort, surf: Surf, starCatch: StarCatch, stargaze: Stargaze, rescue: Rescue, cure: CureMaker, rocket: RocketFlight, gloomSwarm: GloomSwarm, crown: CrownBattle, minecart: MineCart, balloon: BalloonFlight, sandChase: SandChase, grumblock: GrumblockBattle, teamBuild: TeamBuild };

// Your best friend from Level 2 on: Qaimi the cat, or Quimi the Chicken Banana.
export const BUDDY = {
  cat: { name: 'Qaimi', face: '😺', hero: { type: 'cat', pattern: 'calico', colors: { main: '#FFFFFF', second: '#F4A340', third: '#5A4636' } }, cos: { hat: 'flowerCrown' } },
  chicken: { name: 'Quimi', face: '🐤', hero: { type: 'chicken', pattern: 'plain', colors: { main: '#FFE066', second: '#fff', third: '#fff' } }, cos: { hat: 'explorerHat' } },
};

// 🐾 "paw" for furry heroes, "wing" for birds, "hand" for people (story lines say {paw} / {paw}s)
export const heroPaw = hero => ({ chicken: 'wing', parrot: 'wing', person: 'hand' }[hero?.type] || 'paw');

const BUDDY_CHAT = [
  'I saved you some {food}! …okay, I ate it. Sorry! 😋',
  '{catch}',
  "Did you know {color} is the BEST colour? You're right!",
  'Race you! …just kidding, my paws are tired.',
  'I love going on adventures with you, {name}!',
  'Sip of {drink} later? 🥤',
  'Look! Is that a coin over there?',
];

export class LevelScene extends Scene {
  async enter() {
    this.levelNum = this.data.levelData ? 0 : (this.data.level || 1);
    this.level = this.data.levelData || await loadLevel(this.levelNum);
    if (this.exited) return;
    const L = this.level;
    this.hero = Save.data.hero;
    this.worldW = L.worldWidth;
    this.wasDone = Save.data.levelsDone.includes(this.levelNum);
    this.coinsAtStart = Save.data.coins;
    this.particles = new Particles();
    this.camera = new Camera();
    this.hud = new HUD();
    this.needs = new NeedsSystem(L.startNeeds);
    this.needs.onEmpty = why => this.nap(why);
    this.player = new Player(this.hero, L.playerStart);
    const b = BUDDY[this.hero.type === 'chicken' ? 'chicken' : 'cat'];
    this.buddyInfo = b; this.buddyHero = b.hero; this.buddyCos = b.cos;
    this.zippyHero = RIVALS[this.hero.type] || RIVALS.cat;   // dogs, pandas, people… race the cat Zippy
    this.zippy = new NPC('zippy', 'Zippy', this.zippyHero, { eyes: 'sunglasses' });
    this.tasks = new TaskSystem(L, this);
    this.world = new (this.worldClass || WORLDS[L.world] || StreetWorld)(this, L);   // My Build World brings its own
    this.platforms = this.world.platforms;
    this.builder = this.world.blocks ? new Builder(this, { creative: !!L.sandbox }) : null;
    if (Save.data.notes.includes(this.levelNum)) {
      const n = this.world.objects.find(o => o.type === 'note');
      if (n) n.taken = true;
      this.world.noteFound = true;
    }
    this.trail = [];
    this.buddy = buddyFollower(b.hero, b.cos, b.name);
    this.buddy.snap(this.player.x - 60, this.player.y);
    this.chatT = 30;
    this.pet = null;
    this.onPetChanged();
    this.setupUnicorns();
    this.mini = null;
    this.pendingMini = null;
    this.event = null;                                   // 👽 surprise events (the alien!)
    this.levelT = 0;
    this.alienAt = AlienInvasion.plan(this.levelNum);     // seconds until Zorgax attacks, or null
    this.explored = { min: L.playerStart, max: L.playerStart };
    this.paused = false;
    this.napping = false;
    this.finished = false;
    this.checkpointX = L.playerStart;
    this.fade = { a: 1, dir: -1, mid: null };
    this.sprintTipT = 0;
    this.hudShown = null;
    this.camera.snap(this.player.x, this.game.view.w, this.worldW);

    this.unsub = [
      Events.on('level:complete', () => this.complete()),
      Events.on('sprint:changed', v => { if (v) this.hud.showSprintTip(false); }),
      Events.on('pet:changed', () => this.onPetChanged()),
    ];

    this.hud.showExplore(false);
    document.getElementById('btn-explore').onclick = e => { e.stopPropagation(); Audio.sfx('boop'); this.tasks.skipTimer(); };
    UI.clear();
    this.hud.show(false);
    Input.setSprint(false);
    Audio.music(L.introMusic || L.music || 'street');
    // the first task (and its talking) starts once the chapter card has gone, so the card never covers a speech box
    this.chapterCard().then(() => { if (!this.exited) this.tasks.next(); });
  }

  // a short "previously on…" card so every level opens like a new episode
  chapterCard() {
    const n = this.levelNum; if (!n || this.level.sandbox || FAST) return Promise.resolve();
    const ch = chap(n), first = { 1: 1, 2: 6, 3: 9 }[ch], total = { 1: 5, 2: 3, 3: 5 }[ch];
    const chName = { 1: '🍌 The Green Capsule', 2: '🚀 The Gloom Crown', 3: "🧱 The Builder's Heart" }[ch];
    const RECAP = {
      1: 'You just woke up inside a glass capsule in Dr. Peel\'s lab. Get out and explore!',
      2: 'You escaped the lab with the power of Earth. Something is whispering in the forest…',
      3: 'Earth and Wind are yours. The sea is calling, and so are the sea friends.',
      4: 'Three powers found! Up the mountain, a wise owl knows Dr. Peel\'s secret.',
      5: 'Pip the hamster is so sleepy. Free your friends and brew the cure!',
      6: 'The Gloom Crown is stealing Planet Bloop\'s colours. The Banana Rocket needs Star Fuel from the Moon!',
      7: 'Fuel tank full! Next stop: Planet Bloop, where all the colours are fading…',
      8: 'The Gloom Mothership floats above Bloop, and Zorgax is trapped inside!',
      9: 'Twinkle found Cubehaven on her star-map. Its Builder\'s Heart has shattered into four shards!',
      10: 'The first shard is somewhere deep in the dark Glimmer Caves. Bring a light!',
      11: 'One shard found! The next one is up on the floating Sky Islands.',
      12: 'Two shards! Captain Gust is flying south to the hot Sunstone Ruins.',
      13: 'Three shards… and the last one is inside Grumblock\'s Fortress.',
      14: 'A secret valley full of lanterns and fireflies. Tonight is the Lantern Picnic!',
    };
    const node = el(`<div class="chapter-card"><div class="cc-ch">${this.level.bonus ? `⭐ Bonus level · ${chName}` : `Chapter ${ch} · ${chName} · Part ${n - first + 1} of ${total}`}</div><div class="cc-name">${this.level.name}</div><div class="cc-recap">${RECAP[n] || ''}</div></div>`);
    (document.getElementById('app') || document.body).appendChild(node);
    this.cardNode = node;
    return new Promise(done => {
      // tap or press a key to skip it; it also goes away by itself
      const out = () => {
        if (this.cardOut !== out) return;
        this.cardOut = null;
        removeEventListener('pointerdown', out); removeEventListener('keydown', out);
        node.classList.add('out'); setTimeout(() => node.remove(), 800);
        done();
      };
      this.cardOut = out;
      setTimeout(out, 3600);
      setTimeout(() => { addEventListener('pointerdown', out); addEventListener('keydown', out); }, 400);
    });
  }

  exit() {
    this.cardOut?.();
    this.cardNode?.remove();
    this.hideTalk(false);
    Dialogue.anchor = null;
    super.exit();
    this.exited = true;
    Dialogue.cancel();
    this.unsub?.forEach(u => u());
    this.tasks?.destroy();
    this.builder?.destroy();
    this.mini?.destroy?.();
    this.event?.destroy?.();
    this.event = null;
    Audio.drone(false); Audio.setTempo(1);
    this.hud?.show(false);
    document.querySelectorAll('.see-through').forEach(n => n.classList.remove('see-through'));
    this.hud?.showSprintTip(false);
    this.hud?.showExplore(false);
  }

  get speakers() {
    const cat = this.hero.type !== 'chicken';
    return {
      hero: { name: this.hero.name, face: heroIcon(this.hero) },
      buddy: { name: this.buddyInfo.name, face: this.buddyInfo.face },
      peapod: { name: 'Mrs. Peapod', face: '🐰' },
      zippy: { name: 'Zippy', face: cat ? '😼' : '🐥' },
      zorgax: { name: 'ZORGAX', face: '👽' },
      unicorn: { name: this.talkUni?.name || 'Unicorn', face: '🦄' },
      glim: { name: 'Princess Glim', face: '👽' },
      nana: { name: 'Nana Mochi', face: '🐰' },
      moonkid: { name: 'Mochi', face: '🐇' },
      wibble: { name: 'Chief Wibble', face: '🟢' },
      wobble: { name: 'Wobble', face: '🟣' },
      jiggle: { name: 'Jiggle', face: '🟠' },
      king: { name: 'King Bloop', face: '👑' },
      zorg: { name: 'Zorgax', face: '👽' },
      crown: { name: 'THE GLOOM CROWN', face: '👑' },
      twinkle: { name: 'Twinkle', face: '⭐' },
      peelr: { name: 'Dr. Peel (radio)', face: '📻' },
      peel: { name: 'Dr. Peel', face: '🧑‍🔬' },
      shell: { name: 'Grandma Shell', face: '🐢' },
      gully: { name: 'Gully', face: '🐦' },
      hoot: { name: 'Professor Hoot', face: '🦉' },
      pip: { name: 'Pip', face: '🐹' },
      bunny: { name: 'Clover', face: '🐰' },
      bean: { name: 'Bean', face: '🐶' },
      fish: { name: 'Bubbles', face: '🐠' },
      kit: { name: 'Kit', face: '🦊' },
      pinchy: { name: 'Pinchy', face: '🦀' },
      hootie: { name: 'Hootie', face: '🦉' },
      narrator: { name: '✨', face: '📖' },
      mortar: { name: 'Master Mortar', face: '🦫' },
      pixel: { name: 'Pixel', face: '🤖' },
      ruby: { name: 'Ruby', face: '🐹' },
      moles: { name: 'Baby Moles', face: '🐹' },
      gust: { name: 'Captain Gust', face: '🐧' },
      sandy: { name: 'Sandy', face: '🐫' },
      grumblock: { name: 'GRUMBLOCK', face: '🗿' },
      grumblockNice: { name: 'Grumblock', face: '🗿' },
      crumbler: { name: 'Crumbler', face: '💨' },
    };
  }

  fill(str) {
    const f = Save.data.form || {};
    return str
      .replaceAll('{name}', this.hero.name)
      .replaceAll('{buddy}', this.buddyInfo.name)
      .replaceAll('{food}', f.food || 'banana bread')
      .replaceAll('{drink}', f.drink || 'banana milk')
      .replaceAll('{color}', f.color || 'yellow')
      .replaceAll('{catch}', f.catchphrase || 'Banana-tastic!')
      .replaceAll('{age}', f.age || '7')
      .replaceAll('{paw}', heroPaw(this.hero))
      .replaceAll('{pet}', this.pet ? petDef(this.pet.petId)?.name.split(' ')[0] : 'pet');
  }

  // 💬 a speech bubble over whoever is talking (you or your buddy); others use the bar
  speakerAt(who) {
    if (this.exited || this.mini?.fullscreen || this.event) return null;
    const e = who === 'hero' ? this.player : who === 'buddy' ? this.buddy : null;
    if (!e || e.x == null) return null;
    const sc = this.game.view.scale, x = (e.x - this.camera.x) * sc, y = (e.y - 120) * sc;
    if (x < 0 || x > this.game.view.w * sc || y < 0) return null;
    return { x, y };
  }
  say(lines) {
    Dialogue.anchor = who => this.speakerAt(who);
    return Dialogue.say(lines.map(l => ({ ...l, text: this.fill(l.text) })), this.speakers);
  }

  get buddyActive() {
    const L = this.level;
    if (L.companion) return true;
    if (L.companionFrom) return this.tasks.i >= this.world.taskIndex(L.companionFrom);
    return false;
  }

  // ---------- tasks & minigames ----------
  onTaskStart(t) {
    // Zorgax never misses his chance: if we reach the last task, he comes now
    if (this.alienAt != null && !this.event && this.tasks.i >= this.tasks.tasks.length - 1) this.alienAt = Math.min(this.alienAt, this.levelT);
    if (t.type === 'minigame') {
      if (t.at) this.pendingMini = t;
      else this.startMini(t);
    }
    if (t.buddySays && this.buddyActive) this.buddy.say(this.fill(t.buddySays), 5);
    this.world.onTaskStart?.(t);
  }

  onTaskEnd(t) { this.world.onTaskEnd?.(t); }

  startMini(t) {
    this.pendingMini = null;
    const M = MINIGAMES[t.minigame];
    if (!M) { console.warn('Unknown minigame', t.minigame); return; }
    this.mini = new M(this, t);
    this.mini.kind = t.minigame;
  }

  // Minigames call this when they are finished.
  endMini({ fade = false, then = null } = {}) {
    const done = () => {
      this.mini?.destroy?.();
      this.mini = null;
      then?.();
      this.tasks.complete();
    };
    if (fade) this.fadeTo(() => { done(); this.camera.snap(this.player.x, this.game.view.w, this.worldW); });
    else done();
  }

  // 👾 Blip zaps a nearby coin every few seconds and it flies into your pocket
  blipZap(dt) {
    this.zapT = (this.zapT ?? 6) - dt;
    if (this.zapT > 0) return;
    this.zapT = 7;
    const W = this.world, f = this.pet;
    const c = W.objects.filter(o => o.type === 'coin' && !o.taken && W.visible(o) && Math.abs(o.x - f.x) < 360)
      .sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
    if (!c) return;
    Audio.sfx('blaster');
    for (let k = 0; k <= 8; k++) this.particles.add({ type: 'sparkle', x: f.x + (c.x - f.x) * k / 8 + (Math.random() - 0.5) * 10, y: f.y - 20 + (c.y - 14 - f.y + 20) * k / 8, life: 0.4, size: 6, color: '#8CFF78' });
    W.collect(c, Save.data);
    f.say('Bleep! ⚡', 1.2);
  }

  // ---------- 👽 surprise events ----------
  canStartEvent() {
    const t = this.tasks.current;
    return !this.event && !this.mini && !this.meeting && !Dialogue.active && !this.tasks.busy && !this.finished && !this.napping && !this.paused
      && this.fade.dir === 0 && t && t.type !== 'minigame' && !this.pendingMini && !this.player.swimming && this.player.onGround;
  }

  startAlien() {
    this.alienAt = null;
    this.dismount();
    this.uni?.say('Neigh! Something scary is coming! 😨', 3);
    this.event = new AlienBattle(this);
  }

  endEvent() {
    this.event?.destroy?.();
    this.event = null;
    Audio.music(this.level.music || 'street');
    this.hud.setTask(this.tasks.text(), { pop: true });
  }

  finishCapsule() {
    this.fadeTo(() => {
      this.mini = null;
      this.particles = new Particles();
      this.teleport(this.level.playerStart, CONFIG.GROUND_Y);
      this.hud.showSprintTip(true);
      this.sprintTipT = 12;
      Audio.music(this.level.music || 'street');
      this.tasks.complete();
    });
  }

  checkpoint() {
    if (this.player.onGround && !this.player.swimming) this.checkpointX = this.player.x;
  }

  teleport(x, y) {
    if (y == null) y = this.world?.blocks ? this.world.groundY(x) : CONFIG.GROUND_Y;
    const p = this.player;
    p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.climbing = false;
    this.trail.length = 0;
    this.buddy.snap(x - 50, y);
    this.pet?.snap(x - 80, y);
    if (this.uni?.mode === 'walk') this.uni.snap(x - 110, y);
    this.camera.snap(x, this.game.view.w, this.worldW);
  }

  onSplash(w) {
    if (!w.river || this.splashing) return;
    this.splashing = true;
    const u = this.uni;
    if (u?.helping) {
      // 🫧 Magic Rescue: your unicorn lifts you straight back to the bank
      Audio.sfx('magic');
      toast(`🫧 ${u.def.name} lifted you out of the deep river with magic!`, 'good');
      setTimeout(() => {
        if (this.exited) return;
        this.teleport(w.bankX);
        this.particles.burst(this.player.x, this.player.y - 50, 24, { type: 'sparkle', colors: u.def.mane, speed: 200, life: 0.8, size: 7 });
        u.say('Careful! The river is too deep! 💦', 3);
        this.splashing = false;
      }, 350);
      return;
    }
    toast('💦 SPLASH! Too deep to swim across. Paddle back to the bank!', 'bad');
    setTimeout(() => {
      if (this.exited) return;
      this.fadeTo(() => { this.teleport(w.bankX); this.splashing = false; });
    }, 700);
  }

  onPetChanged() {
    const id = Pets.active;
    if (this.pet?.petId === id) return;
    this.pet = id ? petFollower(id) : null;
    this.pet?.snap(this.player.x - 80, this.player.y);
  }

  fadeTo(mid) { this.fade = { a: this.fade.a, dir: 1, mid }; }

  updateFade(dt) {
    const f = this.fade;
    if (f.dir === 1) {
      f.a = Math.min(1, f.a + dt * 2.5);
      if (f.a >= 1) { f.dir = -1; const m = f.mid; f.mid = null; m?.(); }
    } else if (f.dir === -1) {
      f.a = Math.max(0, f.a - dt * 2);
      if (f.a <= 0) f.dir = 0;
    }
  }

  // ---------- actions ----------
  handleActions() {
    if (Input.consume('pause')) return this.openPause();
    if (Input.consume('shop')) return this.openShop();
    if (Input.consume('power')) return this.openPowers();
    if (Input.consume('unicorn')) return this.unicornKey();
    if (Input.consume('eat')) this.eat();
    if (Input.consume('drink')) this.drink();
  }

  eat() {
    const inv = Save.data.inventory;
    if (inv.onion > 0) {
      inv.onion--;
      this.needs.eat(20);
      this.player.boost = CONFIG.ONION.seconds;
      this.player.doAction('eat');
      Audio.sfx('nom'); Audio.sfx('powerup');
      this.particles.burst(this.player.x, this.player.y - 40, 24, { type: 'sparkle', colors: ['#C8F8A0', '#FFF3A6'], speed: 200, life: 0.8, size: 7 });
      toast('🥕 CARROT POWER! Super fast + big jumps for 30 s!', 'gold');
      Events.emit('item:used', { item: 'onion', action: 'eat' });
    } else if (inv.banana > 0) {
      inv.banana--;
      this.needs.eat(35);
      this.player.doAction('eat');
      Audio.sfx('nom');
      toast('🍌 Yum! Hunger refilled.', 'good');
      Events.emit('item:used', { item: 'banana', action: 'eat' });
    } else {
      toast('No food! Find a 🍌 or buy one in the 🛒 shop.', 'bad');
      return;
    }
    Save.write();
  }

  drink() {
    const src = this.world.nearWater(this.player.x);
    if (src) {
      this.needs.drink(60);
      this.player.doAction('drink');
      Audio.sfx('gulp');
      this.particles.burst(this.player.x + this.player.facing * 20, this.player.y - 40, 10, { type: 'drop', color: '#5BC0EB', speed: 100, g: 400, life: 0.6, size: 4 });
      toast('💧 Ahh, refreshing!', 'good');
      Events.emit('player:action', { action: 'drink', near: src.id });
    } else if (Save.data.inventory.water > 0) {
      Save.data.inventory.water--; Save.write();
      this.needs.drink(50);
      this.player.doAction('drink');
      Audio.sfx('gulp');
      Events.emit('player:action', { action: 'drink', near: 'bottle' });
    } else {
      toast(this.level.noWaterHint || 'No water here. Look for something to drink 💧', 'bad');
    }
  }

  openPowers() {
    if (!Powers.anyUnlocked()) return;
    this.paused = true; Input.releaseAll();
    openPowerWheel(id => { this.paused = false; if (id) this.usePower(id); });
  }

  usePower(id) {
    if (!Powers.ready(id)) { toast(`Recharging… ${Powers.cooldownLeft(id).toFixed(1)}s`); return; }
    Powers.trigger(id);
    const p = this.player;
    p.doAction('cast', 0.8);
    const cols = { earth: ['#7CE8A3', '#FFF3A6', '#A8E6A1'], wind: ['#FFFFFF', '#D8F3FF', '#BDE6FF'], water: ['#9ED8FF', '#5BC0EB', '#FFFFFF'], space: ['#B79CFF', '#FFF3A6', '#7B68D9'] }[id];
    this.particles.burst(p.x, p.y - 50, 20, { type: 'sparkle', colors: cols, speed: 180, life: 0.8, size: 7 });
    if (this.mini?.onPower?.(id)) { Events.emit('power:used', { power: id, target: this.mini.kind }); return; }
    const target = this.world.powerTarget(id, p.x);
    if (target && this.world.onPower(id, target)) {
      target.powered = true;
      Events.emit('power:used', { power: id, target: target.id, type: target.type });
    } else {
      this.world.powerFallback(id, p);
      Events.emit('power:used', { power: id, target: null });
    }
  }

  openShop() {
    this.paused = true; Input.releaseAll();
    openShop(() => { this.paused = false; });
  }

  openPause() {
    this.paused = true; Input.releaseAll();
    this.hideTalk(true);                     // a speech box would sit on top of the pause menu
    this.cardOut?.();
    const node = el(`<div class="screen overlay"><div class="panel center" style="width:min(380px,92vw)"><h2>⏸ Paused</h2><div class="spacer"></div>
      <div style="display:flex;flex-direction:column;gap:12px;align-items:stretch">
        <button class="btn green" data-a="resume">▶ Keep playing</button>
        <button class="btn" data-a="shop">🛒 Shop</button>
        <button class="btn blue" data-a="settings">⚙️ Settings</button>
        ${this.level.sandbox ? '<button class="btn purple" data-a="clear">🧹 Clear my world</button>' : '<button class="btn purple" data-a="restart">🔄 Restart level</button>'}
        <button class="btn ghost" data-a="map">${this.level.sandbox && ['title', 'hub'].includes(this.data.from) ? backLabel(this.data.from, 'Back to ') : '🗺️ Back to map'}</button>
      </div></div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      Audio.sfx('boop');
      if (a === 'resume') { UI.close(node); this.paused = false; this.hideTalk(false); }
      if (a === 'shop') { UI.close(node); openShop(() => { this.paused = false; this.hideTalk(false); }); }
      if (a === 'settings') openSettings({ onReset: () => this.game.go('title') });
      if (a === 'restart') { UI.close(node); if (this.level.sandbox) this.game.go('build'); else this.game.go('level', { level: this.levelNum }); }
      if (a === 'map') { UI.close(node); if (this.level.sandbox && ['title', 'hub'].includes(this.data.from)) { this.game.go(this.data.from); return; } this.game.go('map', { chapter: this.level.sandbox ? 3 : chap(this.levelNum) }); }
      if (a === 'clear' && confirm('Clear your whole Build World? This cannot be undone!')) { UI.close(node); this.clearWorld?.(); this.paused = false; }
    });
    this.extendPause?.(node);
    UI.overlay(node);
  }

  hideTalk(on) { const d = document.getElementById('dialogue'); if (d) d.style.visibility = on ? 'hidden' : ''; }

  nap(why) {
    if (this.napping || this.finished) return;
    this.napping = true;
    this.player.napping = true;
    Input.setSprint(false);
    Audio.sfx('yawn');
    toast(why === 'hungry' ? '😴 Too hungry… nap time! Eat 🍌 more often.' : '😴 Too thirsty… nap time! Drink 💧 more often.', 'bad');
    setTimeout(() => {
      if (this.exited) return;
      this.fadeTo(() => {
        this.needs.refill();
        this.player.napping = false;
        this.teleport(this.checkpointX);
        this.napping = false;
        toast('☀️ All rested! Back at your last checkpoint.', 'good');
      });
    }, 2200);
  }

  complete() {
    if (this.finished) return;
    this.finished = true;
    const s = Save.data;
    if (!s.levelsDone.includes(this.levelNum)) s.levelsDone.push(this.levelNum);
    if (!this.level.bonus) s.levelUnlocked = Math.max(s.levelUnlocked, Math.min(13, this.levelNum + 1));
    const W = this.world;
    const allCoins = W.coinsTaken >= W.coinTotal;
    const note = W.noteFound || s.notes.includes(this.levelNum);
    const stars = 1 + (allCoins ? 1 : 0) + (note ? 1 : 0);
    s.stars[this.levelNum] = Math.max(s.stars[this.levelNum] || 0, stars);
    Save.write();
    Audio.sfx('fanfare');
    this.particles.confetti(this.player.x, this.player.y - 120, 90);
    this.hud.setTask('🎉 Level complete!', { pop: true });
    setTimeout(() => {
      if (this.exited) return;
      const earned = Save.data.coins - this.coinsAtStart;
      const pw = this.level.unlockPower && Data.powers[this.level.unlockPower];
      const pet = this.level.petReward && petDef(this.level.petReward);
      const starRow = [1, 2, 3].map(i => `<span class="${i <= stars ? '' : 'dim'}">⭐</span>`).join('');
      const node = el(`<div class="screen overlay"><div class="panel complete-panel"><div class="stars">${starRow}</div><h2>${this.level.bonus ? '⭐ Bonus level' : `Level ${this.levelNum}`} Complete!</h2><p class="muted">${this.level.name}</p>
        <div class="stat"><span>🪙 Mew Coins earned</span><span>+${earned}</span></div>
        <div class="stat"><span>🪙 Coins found</span><span>${W.coinsTaken} / ${W.coinTotal} ${allCoins ? '⭐' : ''}</span></div>
        <div class="stat"><span>📜 Secret lab note</span><span>${note ? 'Found! ⭐' : 'Still hidden…'}</span></div>
        <div class="stat"><span>❤️ Kindness hearts</span><span>${Save.data.hearts}</span></div>
        ${pw ? `<div class="stat"><span>✨ Power unlocked</span><span>${pw.icon} ${pw.name}</span></div>` : ''}
        ${pet ? `<div class="stat"><span>🐾 New pet</span><span>${pet.icon} ${pet.name}</span></div>` : ''}
        <div class="spacer"></div><button class="btn big green pulse">🎁 Open your reward!</button></div></div>`);
      node.querySelector('button').onclick = () => { Audio.sfx('boop'); this.game.go('reward', { level: this.levelNum, replay: this.wasDone }); };
      UI.overlay(node);
    }, 1800);
  }

  // ---------- 🦄 unicorn friends ----------
  setupUnicorns() {
    this.unicorns = [];
    this.uni = null;            // the unicorn helping you right now (walking or carrying you)
    this.wished = false;
    this.meeting = false;
    const p = this.player;
    const local = Unicorns.forLevel(this.levelNum);
    const comp = Unicorns.companion, mode = Unicorns.mode;
    if (comp && (mode === 'walk' || mode === 'ride')) {
      const u = new Unicorn(comp, 'walk', p.x - 110, p.y);
      this.unicorns.push(u); this.uni = u;
      if (mode === 'ride') this.mount(u);
    }
    if (local && local.id !== this.uni?.id) {
      const friend = Unicorns.isFriend(local.id);
      this.unicorns.push(new Unicorn(local.id, friend ? 'home' : 'wild', local.x, this.world.groundY(local.x)));
      if (!friend) setTimeout(() => {
        if (!this.exited && !this.finished) toast('✨ Psst… a shy unicorn lives somewhere in this level. Can you find it? 🦄', 'gold');
      }, FAST ? 2500 : 9000);
    }
  }

  // what the unicorn menu can offer right now
  unicornState(id) {
    const u = this.unicorns.find(x => x.id === id && x.mode !== 'leave');
    const mode = !u ? 'home' : u.mode === 'arrive' ? 'walk' : u.mode === 'wild' ? 'home' : u.mode;
    const p = this.player;
    const busy = !!(this.mini || this.event);
    const canRide = !busy && !p.swimming && !p.climbing;
    const name = UNICORNS[id].name;
    return {
      mode, present: !!u, withYou: mode === 'walk' || mode === 'ride', wished: this.wished, canRide,
      rideWhy: busy ? 'Not right now! Finish this first 🙂' : 'Get out of the water first! 💦',
      label: { walk: `🚶 ${name} is walking with you. Its magic keeps you safe!`, ride: '🏇 You are riding! Super fast and big jumps!', wait: `🌳 ${name} is waiting for you here.`, home: u ? `🏡 ${name} is relaxing nearby.` : `🏡 ${name} is at home. Ask them to come!` }[mode],
      short: { walk: '🚶 With you', ride: '🏇 Carrying you', wait: '🌳 Waiting', home: '🏡 At home' }[mode],
    };
  }

  unicornKey() {
    const wild = this.unicorns.find(u => u.mode === 'wild' && u.near);
    if (wild) return this.meetUnicorn(wild);
    this.openUnicorns();
  }

  tapUnicorn(u) {
    if (u.mode === 'wild') {
      if (Math.abs(u.x - this.player.x) > 260) { u.say('Come closer! ✨', 2); Audio.sfx('neigh'); return; }
      return this.meetUnicorn(u);
    }
    u.love = 1; Audio.sfx('neigh');
    this.openUnicorns(u.id);
  }

  meetUnicorn(u) {
    if (this.meeting || this.event || this.mini?.fullscreen) return;
    this.meeting = true;
    Audio.sfx('neigh'); Audio.sfx('harp');
    u.love = 1; u.glow = 1;
    this.talkUni = u.def;
    this.say([
      { who: 'unicorn', text: u.def.hello },
      { who: 'hero', text: 'Wow… a REAL unicorn! Will you be my friend?' },
      { who: 'unicorn', text: 'Yes! Friends forever! 💖 My magic can keep you safe. Ask me to walk with you, or hop on my back for a ride!' },
    ]).then(() => {
      this.meeting = false;
      if (this.exited) return;
      Unicorns.befriend(u.id);
      u.mode = 'home'; u.love = 1;
      Audio.sfx('fanfare');
      this.particles.confetti(u.x, u.y - 120, 60);
      this.openUnicorns(u.id, { welcome: true });
    });
  }

  openUnicorns(sel, opts) {
    if (!Unicorns.any) { toast('🦄 You have no unicorn friends yet. Look for one in a magical place: the forest, the beach or the mountain!'); return; }
    if (this.paused || this.finished) return;
    this.paused = true; Input.releaseAll();
    openUnicornMenu(this, sel, (a, id) => { this.paused = false; if (a) this.unicornDo(a, id); }, opts);
  }

  unicornDo(a, id) {
    const def = UNICORNS[id], p = this.player;
    let u = this.unicorns.find(x => x.id === id && x.mode !== 'leave');
    if (a === 'wish') return this.makeWish(u, def);
    if (a === 'walk' || a === 'ride') {
      if (this.uni && this.uni !== u) this.sendHome(this.uni);
      if (a === 'ride') {
        if (!u) { u = new Unicorn(id, 'walk', p.x, p.y); this.unicorns.push(u); }
        this.uni = u;
        Audio.sfx('portal');
        this.mount(u);
        u.say('Hold on tight! 🏇', 2.5);
      } else {
        if (!u) {
          // gallops in from the edge of the screen
          const side = p.facing > 0 ? -1 : 1;
          u = new Unicorn(id, 'arrive', p.x + side * (this.game.view.w * 0.6 + 120), this.world.groundY(p.x));
          this.unicorns.push(u);
          toast(`🦄 ${def.name} is on the way!`);
          u.say('Coming! ✨', 2);
        } else if (u.mode === 'ride') this.dismount();
        else if (!u.withYou) u.mode = 'arrive';
        Audio.sfx('gallop');
        this.uni = u;
        u.say("Let's go together! 💖", 2.5);
      }
      Unicorns.setCompanion(id, a);
      return;
    }
    if (!u) return;
    if (a === 'wait') {
      if (u.mode === 'ride') this.dismount();
      u.mode = 'wait'; u.waitX = u.x;
      if (this.uni === u) this.uni = null;
      Unicorns.setCompanion(id, 'home');
      u.say("I'll wait right here! 🌳", 3);
      Audio.sfx('neigh');
    }
    if (a === 'home') {
      this.sendHome(u);
      Unicorns.setCompanion(id, 'home');
    }
  }

  sendHome(u) {
    if (u.mode === 'ride') this.dismount();
    const local = Unicorns.forLevel(this.levelNum);
    u.stayHome = local?.id === u.id;
    u.leaveX = u.stayHome ? u.homeX : this.player.x + (this.player.facing > 0 ? -1 : 1) * (this.game.view.w + 300);
    u.leaveX = Math.max(-200, Math.min(this.worldW + 200, u.leaveX));
    u.mode = 'leave';
    u.say('Bye bye! See you soon! 👋', 2.5);
    Audio.sfx('gallop');
    if (this.uni === u) this.uni = null;
  }

  mount(u) {
    const p = this.player;
    u.mode = 'ride';
    u.x = p.x; u.y = p.y; u.facing = p.facing;
    p.mount = u;
    p.climbing = false; p.gliding = false;
    Audio.sfx('neigh');
    this.particles.burst(p.x, p.y - 60, 24, { type: 'sparkle', colors: u.def.mane, speed: 200, life: 0.8, size: 7 });
  }

  dismount(why = null) {
    const p = this.player, u = p.mount;
    if (!u) return;
    p.mount = null;
    u.mode = 'walk';
    u.snap(p.x - p.facing * 100, this.world.groundY(p.x - p.facing * 100));
    Unicorns.setCompanion(u.id, 'walk');
    if (why === 'splash') u.say('Splash! Swim, little one, I will wait on the bank! 💦', 3);
  }

  // 🌟 one wish per level
  makeWish(u, def) {
    if (this.wished) return;
    this.wished = true;
    const p = this.player;
    Audio.sfx('wish');
    Economy.add(50);
    this.needs.refill();
    for (let i = 0; i < 24; i++) this.particles.add({ type: 'text', text: i % 3 ? '🪙' : '🌟', x: p.x + (Math.random() - 0.5) * 300, y: p.y - 260 - Math.random() * 80, vy: 160 + Math.random() * 80, life: 1.6, size: 20 });
    this.particles.burst(p.x, p.y - 60, 30, { type: 'sparkle', colors: def.mane, speed: 240, life: 1, size: 8 });
    this.particles.floatText(p.x, p.y - 140, '+50 🪙', '#FFE066');
    toast(`🌟 ${def.name} granted your wish! +50 🪙 and full 🍌💧 energy!`, 'gold');
    if (u) { u.glow = 1; u.love = 1; u.say('Wish granted! 🌟', 2.5); }
  }

  // ---------- loop ----------
  syncHud() {
    const want = !this.mini?.fullscreen || !!this.mini.hud;
    if (want !== this.hudShown) { this.hudShown = want; this.hud.show(want); }
  }

  // 👻 when you walk behind the touch buttons (e.g. at the start of a level on a phone), they fade so you can see yourself
  padsSeeThrough(dt) {
    if ((this.padT = (this.padT || 0) - dt) > 0) return;
    this.padT = 0.2;
    const p = this.player, x = p.x - this.camera.x, full = this.mini?.fullscreen;
    for (const id of ['dpad', 'actions']) {
      const n = document.getElementById(id); if (!n) continue;
      const r = n.getBoundingClientRect();
      let hit = false;
      if (r.width && !full) { const a = this.game.toVirtual(r.left, r.top), b = this.game.toVirtual(r.right, r.bottom); hit = x + 24 > a.x && x - 24 < b.x && p.y > a.y && p.y - 80 < b.y; }
      n.classList.toggle('see-through', hit);
    }
  }

  update(dt) {
    super.update(dt);
    if (!this.world) return;
    this.updateFade(dt);
    this.syncHud();
    this.padsSeeThrough(dt);
    if (this.mini?.fullscreen) {
      if (Input.consume('pause') && !this.paused) this.openPause();
      if (!Dialogue.active && this.fade.dir !== 1 && !this.paused) this.mini.update(dt);
      this.particles.update(dt);
      return;
    }

    this.particles.update(dt);
    this.world.update(dt);
    this.zippy.update(dt);
    const blocked = this.paused || Dialogue.active || this.fade.dir === 1 || this.finished;
    if (blocked && !this.paused && !this.finished && Input.consume('pause')) this.openPause();   // ⏸ works mid-conversation too
    const p = this.player;
    const ev = this.event;
    if (!blocked) {
      this.levelT += dt;
      if (this.alienAt != null && this.levelT >= this.alienAt && this.canStartEvent()) this.startAlien();
      if (ev?.wantsTaps && Input.consume('power')) ev.fireAuto();
      else if (!ev && this.mini?.wantsTaps && Input.consume('power')) this.mini.fireAuto?.();
      this.handleActions();
      p.update(dt, this.napping ? NO_INPUT : Input, this);
      if (p.x < this.explored.min) this.explored.min = p.x;
      if (p.x > this.explored.max) this.explored.max = p.x;
      const calm = Save.data.settings.calmMode ? 1 / CONFIG.CALM_MULT : 1;
      if (Pets.perk === 'zap' && this.pet && !ev) this.blipZap(dt);
      if (ev) ev.update(dt);
      else if (!this.napping) {
        this.uni?.care(this);
        if (!this.level.sandbox) this.needs.update(dt * calm);
        if (Pets.perk === 'nectar') this.needs.eat(dt * 0.1);
      }
      this.world.interact(p);
      if (!this.event) this.mini?.update(dt);
      if (this.builder && !this.event) this.builder.update(dt);
      if (this.pendingMini && !this.tasks.busy && !this.event) {
        const at = this.world.find(this.pendingMini.at);
        if (at && Math.abs(p.x - at.x) < (this.pendingMini.radius || 80) && Math.abs(p.y - at.y) < 90) this.startMini(this.pendingMini);
      }
      if (!this.event) this.tasks.update(dt);
      Powers.update(dt);
      if (this.sprintTipT > 0) { this.sprintTipT -= dt; if (this.sprintTipT <= 0) this.hud.showSprintTip(false); }
      if (!ev?.wantsTaps && !this.mini?.wantsTaps) this.handleTaps();
      else if (this.mini?.onTap && !ev) this.blockTaps();
      if (!ev) this.chatter(dt);
    } else if (this.finished) {
      p.update(dt, NO_INPUT, this);
    }

    // followers walk the hero's path
    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(last.x - p.x, last.y - p.y) > 5) { this.trail.push({ x: p.x, y: p.y, g: p.onGround || p.state === 'climb' || p.state === 'swim' }); if (this.trail.length > 160) this.trail.shift(); }
    if (this.buddyActive) {
      if (!this.buddyWasOn) { const o = this.world.find('buddy'); this.buddy.snap(o ? o.x : p.x - 60, o ? o.y : p.y); this.buddyWasOn = true; }
      this.buddy.update(dt, this.trail, p);
    }
    this.pet?.update(dt, this.trail, p);
    for (const u of this.unicorns) u.update(dt, this.trail, p, this);
    if (this.unicorns.some(u => u.gone)) this.unicorns = this.unicorns.filter(u => !u.gone);
    if (p.mount && (p.swimming || p.climbing || this.event || (this.mini && !this.mini.fullscreen))) this.dismount(p.swimming ? 'splash' : null);
    const wildNear = this.unicorns.some(u => u.mode === 'wild' && u.near);
    this.hud.setUnicorn(Unicorns.any || wildNear, wildNear);

    this.camera.follow(p.x, dt, this.game.view.w, this.worldW);
    const inv = Save.data.inventory;
    this.hud.setNeeds(this.needs.hunger, this.needs.thirst);
    this.hud.setCoins(Save.data.coins);
    this.hud.setInventory();
    this.hud.setReady(inv.banana + inv.onion > 0 && (this.needs.hunger < 70 || inv.onion > 0), !!this.world.nearWater(p.x) || (inv.water > 0 && this.needs.thirst < 60));
  }

  // Tap a pet to pat it; tap your buddy for a chat.
  // 🧱 taps in a block world: minigame first, then world things (sheep, levers), then building
  blockTaps() {
    for (const tp of Input.taps) {
      const wx = tp.x + this.camera.x, wy = tp.y;
      if (this.mini?.onTap?.(wx, wy, tp.alt)) continue;
      if (this.world.onTap?.(wx, wy)) continue;
      if (this.builder && !this.event) {
        const g = this.world.blocks, id = g.get(g.col(wx), g.row(wy));
        if (this.builder.on || tp.alt) { this.builder.tap(wx, wy, tp.alt); continue; }
        // not in build mode: tapping a block next to you still mines it
        if (id && Math.hypot((g.col(wx) + 0.5) * 40 - this.player.x, wy - (this.player.y - 40)) < 220) { this.builder.tap(wx, wy, true); continue; }
      }
    }
  }

  // things that walk around and can't be built inside
  blockBodies() {
    const out = [];
    if (this.buddyActive) out.push(this.buddy);
    for (const o of this.world.objects) if (o.type === 'npc' && this.world.visible(o) && !o.hiddenNow) out.push({ x: o.x, y: o.y });
    return out;
  }

  handleTaps() {
    for (const tp of Input.taps) {
      const wx = tp.x + this.camera.x, wy = tp.y;
      if (this.world.blocks) {
        const u = this.unicorns.find(u => u.mode !== 'leave' && u.hit(wx, wy));
        if (u) { this.tapUnicorn(u); continue; }
        if (this.pet && Math.hypot(wx - this.pet.x, wy - (this.pet.y - 20)) < 30 && !this.builder?.on) { this.pet.love = 1; Pets.pat(this.pet.petId); continue; }
        if (this.mini?.onTap?.(wx, wy, tp.alt)) continue;
        if (this.world.onTap?.(wx, wy)) continue;
        const g = this.world.blocks, id = g.get(g.col(wx), g.row(wy));
        if (this.builder.on || tp.alt) { this.builder.tap(wx, wy, tp.alt); continue; }
        if (id && Math.hypot((g.col(wx) + 0.5) * 40 - this.player.x, wy - (this.player.y - 40)) < 220) { this.builder.tap(wx, wy, true); continue; }
      }
      const u = this.unicorns.find(u => u.mode !== 'leave' && u.hit(wx, wy));
      if (u) { this.tapUnicorn(u); continue; }
      if (this.pet && Math.hypot(wx - this.pet.x, wy - (this.pet.y - 20)) < 45) {
        this.pet.love = 1; Pets.pat(this.pet.petId);
        for (let i = 0; i < 4; i++) this.particles.add({ type: 'text', text: '💕', x: this.pet.x + (Math.random() - 0.5) * 30, y: this.pet.y - 40, vy: -60, life: 1, size: 18 });
      } else if (this.buddyActive && Math.hypot(wx - this.buddy.x, wy - (this.buddy.y - 45)) < 50) {
        this.buddy.say(this.fill(BUDDY_CHAT[Math.floor(Math.random() * BUDDY_CHAT.length)]));
        Audio.sfx(heroSound(this.hero));
      }
    }
  }

  chatter(dt) {
    if (!this.buddyActive) return;
    this.chatT -= dt;
    if (this.chatT <= 0) {
      this.chatT = 40 + Math.random() * 30;
      const lines = this.pet ? [...BUDDY_CHAT, 'Your {pet} is SO cute! 🥰'] : BUDDY_CHAT;
      this.buddy.say(this.fill(lines[Math.floor(Math.random() * lines.length)]));
    }
  }

  targetObj() {
    const t = this.tasks.current;
    if (!t || this.tasks.busy || this.event) return null;
    const W = this.world, px = this.player.x;
    const nearest = test => {
      const items = W.objects.filter(o => test(o) && W.visible(o));
      items.sort((a, b) => Math.abs(a.x - px) - Math.abs(b.x - px));
      return items[0] || null;
    };
    switch (t.type) {
      case 'reach': return W.find(t.target);
      case 'usePower': return t.target ? W.find(t.target) : nearest(o => o.type === t.targetType && !o.powered);
      case 'action': return t.near ? W.find(t.near) : null;
      case 'talk': return W.find(t.npc);
      case 'collect': return nearest(o => o.type === (t.targetType || t.item) && !o.taken && !o.lit && !o.pressed);
      case 'craft': return nearest(o => o.type === 'workbench');
      case 'place': return t.near ? W.find(t.near) : null;
      case 'build': {
        const b = W.bps?.[t.blueprint];
        if (!b) return null;
        const k = W.nextBlueprintCell(b, px);
        return k ? { x: (k.c + 0.5) * 40, y: CONFIG.GROUND_Y - k.r * 40, arrowH: 60 } : null;
      }
      case 'gather': {
        if (t.near) return W.find(t.near);
        const want = [].concat(t.block);
        if (want.includes('wool') || want.some(b => b.startsWith('wool'))) return nearest(o => o.type === 'sheep' && !o.sheared && (want.includes('wool') || want.includes(o.wool)));
        const g = W.blocks;
        let best = null, bd = Infinity;
        for (let c = 0; c < g.cols; c++) for (let r = 0; r < g.rows; r++) {
          const id = g.get(c, r);
          if (!id || !(want.includes(id) || want.includes(BLOCKS[id].drop))) continue;
          const d = Math.abs((c + 0.5) * 40 - px) + r * 4 + (r > 3 ? 600 : 0); // blocks you can reach first
          if (d < bd) { bd = d; best = { x: (c + 0.5) * 40, y: CONFIG.GROUND_Y - r * 40, arrowH: 60 }; }
        }
        return best;
      }
      case 'minigame':
        if (this.pendingMini) return W.find(this.pendingMini.at);
        return this.mini?.target?.() || null;
    }
    return null;
  }

  draw(ctx) {
    const { w, h } = this.game.view;
    if (!this.world) { ctx.fillStyle = '#2b2140'; ctx.fillRect(0, 0, w, h); return; }
    if (this.mini?.fullscreen) {
      this.mini.draw(ctx);
      this.particles.draw(ctx);
    } else {
      const camX = this.camera.x;
      const shake = this.event?.shake > 0 && !Save.data.settings.calmMode ? this.event.shake * 10 : 0;
      ctx.save();
      if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      this.world.drawBackground(ctx, camX, w, h);
      ctx.save();
      this.camera.apply(ctx);
      this.world.drawWorld(ctx, camX, w);
      this.mini?.drawWorld?.(ctx);
      this.builder?.drawWorld(ctx);
      this.event?.drawWorld(ctx);
      this.zippy.draw(ctx);
      for (const u of this.unicorns) u.draw(ctx);
      if (this.buddyActive) this.buddy.draw(ctx);
      this.pet?.draw(ctx);
      this.player.draw(ctx);
      this.uni?.drawShield(ctx, this.player);
      this.world.drawFront(ctx, camX, w);
      this.particles.draw(ctx);
      ctx.restore();
      this.world.drawOverlay(ctx, camX, w, h);

      ctx.save();
      ctx.translate(-Math.round(camX), 0);
      const tgt = this.targetObj();
      if (tgt && tgt.x > camX && tgt.x < camX + w) {
        const top = tgt.y - (tgt.arrowH || (tgt.type === 'npc' ? 150 : tgt.type === 'fountain' ? 240 : 70));
        text(ctx, '⬇', tgt.x, top + Math.sin(this.t * 5) * 6, { size: 34, color: '#FFE066', width: 6 });
      }
      this.drawSniff(ctx);
      ctx.restore();
      if (tgt && (tgt.x < camX || tgt.x > camX + w)) {
        const right = tgt.x > camX + w;
        const ax = right ? w - 70 : 70, ay = h * 0.5;
        const dist = Math.round(Math.abs(tgt.x - this.player.x) / 40);
        text(ctx, right ? '➡' : '⬅', ax + Math.sin(this.t * 6) * 5 * (right ? 1 : -1), ay, { size: 44, color: '#FFE066', width: 7 });
        text(ctx, `${dist} m`, ax, ay + 34, { size: 16, width: 4 });
      }
      this.mini?.drawScreen?.(ctx, w, h);
      ctx.restore();
      this.event?.drawScreen(ctx, w, h);
      if (this.player.boost > 0) text(ctx, `🧅 ${Math.ceil(this.player.boost)}s`, w / 2, 96, { size: 20, color: '#C8F8A0', width: 5 });
    }
    if (this.fade.a > 0) { ctx.fillStyle = `rgba(30,20,40,${this.fade.a})`; ctx.fillRect(0, 0, w, h); }
  }

  // Kit the fox points its nose at the nearest coin.
  drawSniff(ctx) {
    if (!this.pet || Pets.perk !== 'sniff') return;
    const W = this.world, f = this.pet;
    let best = null, bd = 1400;
    for (const o of W.objects) {
      if (o.type !== 'coin' || o.taken || !W.visible(o)) continue;
      const d = Math.abs(o.x - f.x);
      if (d < bd) { bd = d; best = o; }
    }
    if (!best) return;
    const dir = best.x > f.x ? 1 : -1;
    const y = f.y - 52 + Math.sin(this.t * 4) * 3;
    text(ctx, '🪙', f.x, y, { size: 16, stroke: null });
    text(ctx, dir > 0 ? '▶' : '◀', f.x + dir * 18, y, { size: 14, color: '#FFE066', width: 3 });
    if (best.y < CONFIG.GROUND_Y - 60) text(ctx, '▲', f.x, y - 16, { size: 12, color: '#FFE066', width: 3 });
  }
}
