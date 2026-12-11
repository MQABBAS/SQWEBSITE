import { CONFIG } from '../config.js';
import { Scene } from '../core/Scene.js';
import { Input, NO_INPUT } from '../core/Input.js';
import { Events } from '../core/EventBus.js';
import { Audio } from '../core/Audio.js';
import { Save } from '../core/Save.js';
import { Camera } from '../core/Camera.js';
import { loadLevel } from '../core/Assets.js';
import { text, OUTLINE as OUT } from '../core/Renderer.js';
import { Player } from '../entities/Player.js';
import { NPC } from '../entities/NPC.js';
import { RIVALS } from '../entities/Character.js';
import { Particles } from '../systems/ParticleSystem.js';
import { NeedsSystem } from '../systems/NeedsSystem.js';
import { TaskSystem } from '../systems/TaskSystem.js';
import { Dialogue } from '../systems/DialogueSystem.js';
import { Powers } from '../systems/PowerSystem.js';
import { StreetWorld } from '../world/StreetWorld.js';
import { CapsuleEscape } from '../minigames/CapsuleEscape.js';
import { Race } from '../minigames/Race.js';
import { HUD } from '../ui/HUD.js';
import { UI, el } from '../ui/UIManager.js';
import { toast } from '../ui/Toast.js';
import { openShop } from '../ui/Shop.js';
import { openSettings } from '../ui/Settings.js';
import { openPowerWheel } from '../ui/PowerWheel.js';

export class LevelScene extends Scene {
  async enter() {
    this.levelNum = this.data.level || 1;
    this.level = await loadLevel(this.levelNum);
    this.hero = Save.data.hero;
    this.worldW = this.level.worldWidth;
    this.wasDone = Save.data.levelsDone.includes(this.levelNum);
    this.coinsAtStart = Save.data.coins;
    this.particles = new Particles();
    this.camera = new Camera();
    this.hud = new HUD();
    this.needs = new NeedsSystem(this.level.startNeeds);
    this.needs.onEmpty = why => this.nap(why);
    this.player = new Player(this.hero, this.level.playerStart);
    this.zippy = new NPC('zippy', 'Zippy', RIVALS[this.hero.type], { eyes: 'sunglasses' });
    this.tasks = new TaskSystem(this.level, this);
    this.world = new StreetWorld(this, this.level);
    this.platforms = this.world.platforms;
    this.capsule = new CapsuleEscape(this);
    this.mode = 'capsule';
    this.race = null;
    this.paused = false;
    this.napping = false;
    this.finished = false;
    this.checkpointX = this.level.playerStart;
    this.fade = { a: 1, dir: -1, mid: null };
    this.sprintTipT = 0;

    this.unsub = [
      Events.on('level:complete', () => this.complete()),
      Events.on('sprint:changed', v => { if (v) this.hud.showSprintTip(false); }),
    ];

    UI.clear();
    this.hud.show(false);
    Input.setSprint(false);
    Audio.music('lab');
    this.tasks.next();
  }

  exit() {
    super.exit();
    this.unsub.forEach(u => u());
    this.tasks.destroy();
    this.hud.show(false);
    this.hud.showSprintTip(false);
  }

  get speakers() {
    const cat = this.hero.type !== 'chicken';
    return {
      hero: { name: this.hero.name, face: cat ? '🐱' : '🐔' },
      peapod: { name: 'Mrs. Peapod', face: '🐰' },
      zippy: { name: 'Zippy', face: cat ? '😼' : '🐥' },
      peel: { name: 'Dr. Peel', face: '🧑‍🔬' },
    };
  }

  say(lines) {
    return Dialogue.say(lines.map(l => ({ ...l, text: l.text.replaceAll('{name}', this.hero.name) })), this.speakers);
  }

  onTaskStart(t) {
    if (t.type === 'minigame' && t.minigame === 'race') this.race = new Race(this);
  }

  checkpoint() { this.checkpointX = this.player.x; }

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

  finishCapsule() {
    this.fadeTo(() => {
      this.mode = 'street';
      this.particles = new Particles();
      this.player.x = this.level.playerStart;
      this.player.y = CONFIG.GROUND_Y;
      this.camera.snap(this.player.x, this.game.view.w, this.worldW);
      this.hud.show(true);
      this.hud.showSprintTip(true);
      this.sprintTipT = 12;
      Audio.music('street');
      this.tasks.complete();
    });
  }

  // ---------- actions ----------
  handleActions() {
    if (Input.consume('pause')) return this.openPause();
    if (Input.consume('shop')) return this.openShop();
    if (Input.consume('power')) return this.openPowers();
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
      toast('🧅 ONION POWER! Super fast + big jumps for 30 s!', 'gold');
      Events.emit('item:used', { item: 'onion', action: 'eat' });
    } else if (inv.banana > 0) {
      inv.banana--;
      this.needs.eat(35);
      this.player.doAction('eat');
      Audio.sfx('nom');
      toast('🍌 Yum! Hunger refilled.', 'good');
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
      toast('No water here. Look for a drain or the fountain 💧', 'bad');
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
    this.player.doAction('cast', 0.8);
    this.particles.burst(this.player.x, this.player.y - 50, 20, { type: 'sparkle', colors: ['#7CE8A3', '#FFF3A6', '#A8E6A1'], speed: 180, life: 0.8, size: 7 });
    if (id === 'earth') {
      const spot = this.world.find('vineSpot');
      if (spot && !spot.grown && Math.abs(this.player.x - spot.x) < 180) {
        this.world.growVine(spot);
        toast('🌱 A giant vine ladder grew! Jump up it!', 'gold');
        Events.emit('power:used', { power: 'earth', target: 'vineSpot' });
      } else {
        this.world.growFlowers(this.player.x, Powers.level('earth'));
        Events.emit('power:used', { power: 'earth', target: null });
      }
    }
  }

  openShop() {
    this.paused = true; Input.releaseAll();
    openShop(() => { this.paused = false; });
  }

  openPause() {
    this.paused = true; Input.releaseAll();
    const node = el(`<div class="screen overlay"><div class="panel center" style="width:min(380px,92vw)"><h2>⏸ Paused</h2><div class="spacer"></div>
      <div style="display:flex;flex-direction:column;gap:12px;align-items:stretch">
        <button class="btn green" data-a="resume">▶ Keep playing</button>
        <button class="btn" data-a="shop">🛒 Shop</button>
        <button class="btn blue" data-a="settings">⚙️ Settings</button>
        <button class="btn ghost" data-a="map">🗺️ Back to map</button>
      </div></div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      Audio.sfx('boop');
      if (a === 'resume') { UI.close(node); this.paused = false; }
      if (a === 'shop') { UI.close(node); openShop(() => { this.paused = false; }); }
      if (a === 'settings') openSettings({ onReset: () => this.game.go('title') });
      if (a === 'map') { UI.close(node); this.game.go('map'); }
    });
    UI.overlay(node);
  }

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
        this.player.x = this.checkpointX;
        this.player.y = CONFIG.GROUND_Y; this.player.vy = 0;
        this.camera.snap(this.player.x, this.game.view.w, this.worldW);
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
    s.levelUnlocked = Math.max(s.levelUnlocked, this.levelNum + 1);
    Save.write();
    Audio.sfx('fanfare');
    this.particles.confetti(this.player.x, this.player.y - 120, 90);
    this.hud.setTask('🎉 Level complete!', { pop: true });
    setTimeout(() => {
      if (this.exited) return;
      const earned = Save.data.coins - this.coinsAtStart;
      const node = el(`<div class="screen overlay"><div class="panel complete-panel"><div class="stars">⭐⭐⭐</div><h2>Level ${this.levelNum} Complete!</h2><p class="muted">${this.level.name}</p>
        <div class="stat"><span>🪙 Mew Coins earned</span><span>+${earned}</span></div>
        <div class="stat"><span>❤️ Kindness hearts</span><span>${Save.data.hearts}</span></div>
        <div class="stat"><span>✨ Power unlocked</span><span>🌱 Earth</span></div>
        <div class="spacer"></div><button class="btn big green pulse">🎁 Open your reward!</button></div></div>`);
      node.querySelector('button').onclick = () => { Audio.sfx('boop'); this.game.go('reward', { level: this.levelNum, replay: this.wasDone }); };
      UI.overlay(node);
    }, 1800);
  }

  // ---------- loop ----------
  update(dt) {
    super.update(dt);
    this.updateFade(dt);
    if (this.mode === 'capsule') {
      if (!Dialogue.active && this.fade.dir !== 1) this.capsule.update(dt);
      this.particles.update(dt);
      return;
    }

    this.particles.update(dt);
    this.world.update(dt);
    this.zippy.update(dt);
    const blocked = this.paused || Dialogue.active || this.fade.dir === 1 || this.finished;
    if (!blocked) {
      this.handleActions();
      this.player.update(dt, this.napping ? NO_INPUT : Input, this);
      const calm = Save.data.settings.calmMode ? 1 / CONFIG.CALM_MULT : 1;
      if (!this.napping) this.needs.update(dt * calm);
      this.world.interact(this.player);
      this.race?.update(dt);
      this.tasks.update(dt);
      Powers.update(dt);
      if (this.sprintTipT > 0) { this.sprintTipT -= dt; if (this.sprintTipT <= 0) this.hud.showSprintTip(false); }
    } else if (this.finished) {
      this.player.update(dt, NO_INPUT, this);
    }
    this.camera.follow(this.player.x, dt, this.game.view.w, this.worldW);

    const inv = Save.data.inventory;
    this.hud.setNeeds(this.needs.hunger, this.needs.thirst);
    this.hud.setCoins(Save.data.coins);
    this.hud.setInventory();
    this.hud.setReady(inv.banana + inv.onion > 0 && (this.needs.hunger < 70 || inv.onion > 0), !!this.world.nearWater(this.player.x) || (inv.water > 0 && this.needs.thirst < 60));
  }

  targetObj() {
    const t = this.tasks.current;
    if (!t || this.tasks.busy) return null;
    switch (t.type) {
      case 'reach': case 'usePower': return this.world.find(t.target);
      case 'action': return t.near ? this.world.find(t.near) : null;
      case 'talk': return this.world.find(t.npc);
      case 'collect': {
        const items = this.world.objects.filter(o => o.type === t.item && !o.taken && this.world.visible(o));
        items.sort((a, b) => Math.abs(a.x - this.player.x) - Math.abs(b.x - this.player.x));
        return items[0] || null;
      }
      case 'minigame': return t.minigame === 'race' && this.race?.state === 'go' ? this.world.find('fountain') : null;
    }
    return null;
  }

  draw(ctx) {
    const { w, h } = this.game.view;
    if (this.mode === 'capsule') {
      this.capsule.draw(ctx);
      this.particles.draw(ctx);
    } else {
      const camX = this.camera.x;
      this.world.drawBackground(ctx, camX, w, h);
      ctx.save();
      this.camera.apply(ctx);
      this.world.drawWorld(ctx, camX, w);
      this.zippy.draw(ctx);
      this.player.draw(ctx);
      this.particles.draw(ctx);
      const tgt = this.targetObj();
      if (tgt && tgt.x > camX && tgt.x < camX + w) {
        const top = tgt.type === 'npc' ? tgt.y - 150 : tgt.type === 'fountain' ? tgt.y - 240 : tgt.y - 70;
        text(ctx, '⬇', tgt.x, top + Math.sin(this.t * 5) * 6, { size: 34, color: '#FFE066', width: 6 });
      }
      ctx.restore();
      if (tgt && (tgt.x < camX || tgt.x > camX + w)) {
        const right = tgt.x > camX + w;
        const ax = right ? w - 70 : 70, ay = h * 0.5;
        const dist = Math.round(Math.abs(tgt.x - this.player.x) / 40);
        text(ctx, right ? '➡' : '⬅', ax + Math.sin(this.t * 6) * 5 * (right ? 1 : -1), ay, { size: 44, color: '#FFE066', width: 7 });
        text(ctx, `${dist} m`, ax, ay + 34, { size: 16, width: 4 });
      }
      this.race?.drawScreen(ctx, w, h);
      if (this.player.boost > 0) text(ctx, `🧅 ${Math.ceil(this.player.boost)}s`, w / 2, 96, { size: 20, color: '#C8F8A0', width: 5 });
    }
    if (this.fade.a > 0) { ctx.fillStyle = `rgba(30,20,40,${this.fade.a})`; ctx.fillRect(0, 0, w, h); }
  }
}
