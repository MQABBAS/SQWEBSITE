import { CONFIG } from '../../config.js';
import { Audio } from '../../core/Audio.js';
import { Save } from '../../core/Save.js';
import { Input } from '../../core/Input.js';
import { petDef } from '../../core/Assets.js';
import { text } from '../../core/Renderer.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { BLOCKS, TILE } from '../../systems/Blocks.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Follower, speech } from '../../entities/Follower.js';
import { drawPet, drawPuppy, drawBunny, drawHamster } from '../../entities/Critters.js';
import { drawCharacter } from '../../entities/Character.js';
import { drawBananaZombie } from '../../entities/BananaZombie.js';
import { UI, el } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import * as S from './Survival.js';

const G = CONFIG.GROUND_Y;
const KITTEN = { type: 'cat', pattern: 'tabby', colors: { main: '#C9C3D6', second: '#FFFFFF', third: '#8F86A3' } };
const PET_INFO = Object.fromEntries(S.LOST_PETS.map(p => [p.id, p]));
const HINT = { roof: 'a roof 🔺', walls: 'walls all the way round 🧱', door: 'a door 🚪', bed: 'a bed 🛏️', room: 'room to stand up' };

// 🌙🍌🧟 Day and night, banana zombies, hearts, lost pets and adventure goals for My Build World.
// The rules live in Survival.js (pure, tested in Node); this class runs them in the scene, draws the
// zombies and pets, and owns the little survival HUD. Test hook: CB.game.scene.survival.
export class SurvivalGame {
  constructor(scene) {
    this.scene = scene;
    this.g = scene.world.blocks;
    this.mode = AgeMode.id;
    this.Z = S.ZOMBIE[this.mode] || S.ZOMBIE.explorer;
    this.maxHearts = S.HEARTS[this.mode] || 4;
    const s = this.s = S.migrateState(Save.data.buildSurvival);
    s.maxHearts = this.maxHearts;
    s.hearts = Math.max(1, Math.min(this.maxHearts, s.hearts || this.maxHearts));
    this.clock = S.clockAt(s.time);
    this.zombies = [];
    this.drops = [];
    this.followers = new Map();
    this.spawnT = 3; this.hurtT = 0; this.regenT = 0; this.squirtT = 0; this.saveT = 0; this.safeT = 0;
    this.lights = []; this.safe = new Set(); this.houses = []; this.gv = -1;
    this.batCd = { t: 0 }; this.swing = null; this.bonks = 0;
    for (const o of scene.world.objects) if (o.type === 'chest' && s.chests.includes(o.id)) { o.open = true; o.openT = 99; }
    for (const p of Object.values(s.pets)) if (p.fr == null) p.fr = S.floorRowAt(this.g, BLOCKS, Math.floor(p.x / TILE), 0);
    this.refresh(true);
    this.mount();
    this.onKey = e => { if ((e.key === 'j' || e.key === 'J') && !e.repeat) this.squirt(); };
    addEventListener('keydown', this.onKey);
  }

  get player() { return this.scene.player; }
  get little() { return this.mode === 'little'; }
  get zombiesOn() { return this.clock.night && !this.s.peaceful; }
  petName(id, p) { return p?.companion ? (petDef(p.petId)?.name?.split(' ')[0] || 'Your pet') : PET_INFO[id]?.name || 'Pet'; }

  // ---------- lights and houses (worked out again whenever a block changes) ----------
  refresh(quiet = false) {
    const g = this.g;
    if (g.version === this.gv) return;
    this.gv = g.version;
    this.lights = S.findLights(g, BLOCKS, G);
    const h = S.findHouses(g, BLOCKS);
    this.houses = h.houses; this.safe = h.safe;
    // a zombie that ended up inside a closed house goes "pop" (it doesn't belong there)
    for (const z of this.zombies) if (!z.happy && S.inSafe(this.safe, Math.floor(z.x / TILE), z.fr)) { z.happy = 2.3; }
    this.houseHint = '';
    if (!this.s.house && this.houses.length) {
      this.s.house = true;
      if (!quiet) { Audio.sfx('fanfare'); toast("🏠 Safe house built! Banana zombies can't get in.", 'gold'); }
      this.goals(quiet);
      this.save();
    } else if (!this.s.house && this.s.bed && g.get(this.s.bed.c, this.s.bed.r) === 'bed') {
      const m = S.houseAt(g, BLOCKS, this.s.bed.c, this.s.bed.r).missing.filter(k => k !== 'bed');
      this.houseHint = m.length ? 'needs ' + m.map(k => HINT[k]).join(', ') : '';
    }
  }

  // ---------- every frame ----------
  update(dt) {
    const sc = this.scene;
    this.drops = this.drops.filter(d => (d.life -= dt) > 0);
    for (const d of this.drops) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 900 * dt; }
    S.batTick(this.batCd, dt);
    if (this.swing && (this.swing.t += dt) > 0.3) this.swing = null;
    if (this.fainted || sc.paused || sc.fade.dir === 1 || sc.finished) { this.renderHud(); return; }
    this.refresh();
    for (const ev of S.tick(this.s, dt)) this.onClock(ev);
    this.clock = S.clockAt(this.s.time);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.squirtT = Math.max(0, this.squirtT - dt);
    // ❤️ hearts come back slowly in the sunshine
    if (!this.clock.night && this.s.hearts < this.maxHearts) {
      this.regenT += dt;
      if (this.regenT > 15) { this.regenT = 0; S.heal(this.s, 1, this.maxHearts); sc.particles.floatText(this.player.x, this.player.y - 100, '+❤️', '#FF8FA3'); }
    } else this.regenT = 0;
    this.updateZombies(dt);
    this.updatePets(dt);
    this.saveT += dt;
    if (this.saveT > 5) this.save();
    this.renderHud();
  }

  onClock(ev) {
    if (ev === 'dusk') { Audio.sfx('chime'); toast('🌇 The sun is setting… banana zombies come out at night! Build a house 🏠 or light some lamps 🏮', 'gold'); }
    if (ev === 'night') {
      this.spawnT = 2;
      Audio.music('night');
      toast(this.s.peaceful ? '🌙 Night time! Peaceful nights are on: no zombies tonight. 😴' : '🌙 Night time! The banana zombies are out… "Braaains… I mean BANAAANAS!" 🍌', 'gold');
    }
    if (ev === 'sunrise') this.morning();
  }

  morning() {
    for (const z of this.zombies) if (!z.happy) { z.happy = 0.01; z.dir = z.x < this.player.x ? -1 : 1; }
    const ok = S.sunrise(this.s, this.little || this.s.peaceful);
    Audio.music('builders'); Audio.sfx('chime');
    toast(ok ? `🌅 Good morning! You made it through the night! 🌙 ${Math.min(3, this.s.nights)}/3` : '🌅 Good morning! The banana zombies turned back into happy bananas. 🍌', 'good');
    this.goals();
    this.save();
  }

  // ---------- 🧟 banana zombies ----------
  updateZombies(dt) {
    const sc = this.scene, p = this.player, on = this.zombiesOn, view = sc.game.view.w, camX = sc.camera.x;
    if (on) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = this.Z.spawnGap * (0.7 + Math.random() * 0.6);
        if (this.zombies.filter(z => !z.happy).length < this.Z.max) this.spawn();
      }
    }
    for (const z of this.zombies) {
      z.t += dt;
      const onScreen = z.x > camX - 60 && z.x < camX + view + 60;
      if (z.happy) {
        // ☀️ a happy banana again: a few hops, then a pop of confetti
        z.happy += dt; z.x += z.dir * 70 * dt;
        if (z.happy > 2.5) {
          z.gone = true;
          if (onScreen) { Audio.sfx('pop'); sc.particles.burst(z.x, z.y - 40, 22, { colors: ['#FFE066', '#FF8FC8', '#7FC8FF', '#7CE8A3'], speed: 220, life: 0.9, size: 7 }); }
        } else if (z.happy < 0.05 && onScreen) sc.particles.floatText(z.x, z.y - 90, 'Yay, sunshine! 🌞', '#FFF3A6');
        continue;
      }
      if (!on) { z.happy = 0.01; z.dir = z.x < p.x ? -1 : 1; continue; }
      z.scared = Math.max(0, z.scared - dt);
      if (z.wanderT > 0) z.wanderT -= dt;
      else if (!z.scared && !z.slip) { const tg = this.targetFor(z); if (tg) z.dir = tg.x < z.x ? -1 : 1; }
      const r = S.stepZombie(z, this.g, BLOCKS, dt, { lights: this.lights, G });
      if (r.slipped && onScreen) { Audio.sfx('boing'); sc.particles.floatText(z.x, z.y - 90, 'Wheee! 🍌', '#FFE066'); }
      z.litT = Math.max(0, (z.litT || 0) - dt);
      if (r.lit && !z.litT && onScreen) { z.litT = 4; sc.particles.floatText(z.x, z.y - 90, 'Too bright! 🙈', '#FFF3A6'); }
      if (z.blockedT > 3) {
        z.blockedT = 0; z.dir *= -1; z.wanderT = 2.5;
        if (onScreen) { Audio.sfx('bonk'); sc.particles.floatText(z.x, z.y - 90, 'Hmph! A wall…', '#D8F5A0'); }
      }
      const ty = G - z.fr * TILE;
      z.y = z.y < ty ? Math.min(ty, z.y + 420 * dt) : Math.max(ty, z.y - 260 * dt);
      z.say -= dt;
      if (z.say <= 0) {
        z.say = 7 + Math.random() * 8;
        if (onScreen) { Audio.sfx('snort'); sc.particles.floatText(z.x, z.y - 96, S.GROANS[Math.floor(Math.random() * S.GROANS.length)], '#D8F5A0'); }
      }
      if (this.hurtT <= 0 && !p.napping && !this.fainted && S.touching(z.x, z.y, p.x, p.y)) this.caught(z);
      for (const [id, pet] of Object.entries(this.s.pets)) {
        if (pet.state === 'home' || pet.state === 'scared' || pet.y == null) continue;
        if (S.touching(z.x, z.y, pet.x, pet.y, 24, 40)) this.petCaught(id, pet);
      }
      const cp = sc.pet;
      if (cp && !cp.captured && cp.move !== 'fly' && S.touching(z.x, z.y, cp.x, cp.y, 24, 40)) this.companionCaught();
      if (Math.abs(z.x - p.x) > 1900) z.gone = true;
    }
    if (this.zombies.some(z => z.gone)) this.zombies = this.zombies.filter(z => !z.gone);
  }

  // who is this zombie shuffling towards? the nearest hero or unsafe pet
  targetFor(z) {
    const p = this.player;
    let best = null, bd = 900;
    const consider = (x, y, w = 1) => { const d = Math.abs(x - z.x) * w + Math.abs(y - z.y) * 0.5; if (d < bd) { bd = d; best = { x, y }; } };
    if (!p.napping) consider(p.x, p.y);
    for (const pet of Object.values(this.s.pets)) if (pet.state !== 'home' && pet.state !== 'scared' && pet.y != null) consider(pet.x, pet.y, 1.15);
    return best;
  }

  // a new zombie, just off-screen, never in the light or inside a room
  spawn() {
    const sc = this.scene, p = this.player, g = this.g, half = sc.game.view.w / 2;
    const pfr = Math.max(0, Math.round((G - p.y) / TILE));
    for (let k = 0; k < 10; k++) {
      const side = Math.random() < 0.5 ? -1 : 1, x = p.x + side * (half + 60 + Math.random() * 260);
      const c = Math.floor(x / TILE);
      if (c < 1 || c >= g.cols - 1) continue;
      let best = -1;
      for (let r = 0; r < g.rows - 1; r++) if (S.canSpawn(g, BLOCKS, c, r, this.lights, G) && (best < 0 || Math.abs(r - pfr) < Math.abs(best - pfr))) best = r;
      if (best < 0) continue;
      return this.addZombie((c + 0.5) * TILE, best, -side);
    }
    return null;
  }
  addZombie(x, fr, dir = 1) {
    const z = S.makeZombie(x, fr, G, this.Z.speed * (0.85 + Math.random() * 0.3));
    z.dir = dir;
    this.zombies.push(z);
    return z;
  }

  caught(z) {
    const sc = this.scene, p = this.player, dir = p.x < z.x ? -1 : 1;
    this.hurtT = this.Z.hurtGap;
    p.hurt(dir);
    z.push = -dir * 160; z.wanderT = 1.2; z.dir = -dir;
    Audio.sfx('oops');
    sc.particles.floatText(p.x, p.y - 100, '-❤️ Boop!', '#FF8FA3');
    if (S.hurt(this.s)) this.faintNow();
    else if (this.s.hearts === 1) toast('❤️ Only 1 heart left! Run home, or eat a 🍌 banana.', 'bad');
  }

  // 💫 friendly fainting: a panel, then you wake up at your bed (or the start)
  faintNow() {
    const sc = this.scene, p = this.player;
    this.fainted = true;
    sc.napping = true; p.napping = true;
    Input.releaseAll();
    const { drop } = S.faint(this.s, Save.data.coins, this.little, this.maxHearts);
    if (drop) Economy.spend(drop);
    for (const z of this.zombies) { z.dir = z.x < p.x ? -1 : 1; z.wanderT = 5; }
    const sp = S.respawnPoint(this.s, this.g, sc.level.playerStart);
    this.respawnAt = sp;
    Audio.sfx('yawn');
    const node = this.panel = el(`<div class="screen overlay bz-faint"><div class="panel center" style="width:min(420px,92vw)">
      <div class="bz-big">💫</div><h2>Oops! The banana zombies got you!</h2>
      <p>${drop ? `You dropped ${drop} 🪙 while running away. Everything else is safe!` : 'You lost nothing. Phew!'}</p>
      <p>You'll wake up ${sp.where === 'bed' ? 'in your cosy bed 🛏️' : 'back in the meadow 🏡'}.</p>
      <div class="spacer"></div><button class="btn green" data-a="wake">☀️ Wake up</button>
      <p class="bz-tip">Tip: walls 2 blocks high, a door 🚪, lamps 🏮, banana peel traps and a 🍌 Banana Bat keep zombies away.</p></div></div>`);
    node.querySelector('[data-a="wake"]').onclick = e => { e.stopPropagation(); Audio.sfx('boop'); this.wake(); };
    UI.overlay(node);
    this.wakeTimer = setTimeout(() => this.wake(), 9000);
    this.save();
  }
  wake() {
    if (!this.panel) return;
    clearTimeout(this.wakeTimer);
    UI.close(this.panel); this.panel = null;
    const sc = this.scene, p = this.player, sp = this.respawnAt;
    sc.fadeTo(() => {
      sc.teleport(sp.x, sp.r != null ? G - sp.r * TILE : undefined);
      p.napping = false; sc.napping = false; this.fainted = false; this.hurtT = 3;
      for (const [id, pet] of Object.entries(this.s.pets)) if (pet.state === 'follow') { this.followers.get(id)?.snap(sp.x - 60, p.y); }
      toast(sp.where === 'bed' ? '🛏️ You woke up in your bed. All hearts back! ❤️' : '🏡 You woke up in the meadow. All hearts back! ❤️', 'good');
    });
  }

  // 🧃 a squirt of sticky juice: gently pushes zombies back (it's juice, not a weapon!)
  squirt() {
    const sc = this.scene, p = this.player;
    if (this.squirtT > 0 || this.fainted || sc.paused) return 0;
    this.squirtT = 0.45;
    const dir = p.facing || 1;
    Audio.sfx('splash');
    p.doAction?.('cast', 0.3);
    for (let i = 0; i < 12; i++) this.drops.push({ x: p.x + dir * 20, y: p.y - 44, vx: dir * (260 + Math.random() * 260), vy: -160 - Math.random() * 160, life: 0.55 + Math.random() * 0.2 });
    const n = S.squirt(this.zombies, p.x, p.y, dir);
    if (n) {
      Audio.sfx('boing');
      const z = this.zombies.find(z => z.scared > 2);
      if (z) sc.particles.floatText(z.x, z.y - 96, 'Eww, sticky juice! 🧃', '#FFB36B');
    }
    return n;
  }

  // 🍌 Banana Strike! Swing the Banana Bat: BONK pushes a zombie back, a few bonks turn it happy.
  get batHeld() { const b = this.scene.builder; return b?.sel === 'bat' && b.bat() ? b.bat() : null; }
  strike() {
    const sc = this.scene, p = this.player, bat = sc.builder?.bat();
    if (!bat) { toast('🍌 Craft a Banana Bat at the 🔨 workbench first! (2 planks + 1 banana rock)'); return null; }
    if (this.fainted || sc.paused || p.napping) return null;
    if (sc.builder.sel !== 'bat') sc.builder.select('bat');
    const facing = p.facing || 1;
    const r = S.batStrike(this.batCd, this.zombies, { x: p.x, y: p.y, facing, bat, mode: this.mode });
    if (!r.swung) return r;
    this.swing = { t: 0, dir: facing, bat };
    p.doAction?.('cast', 0.25);
    Audio.sfx('whoosh');
    const z = r.hit;
    if (z) {
      Audio.sfx('bonk');
      sc.particles.burst(z.x - facing * 6, z.y - 40, 14, { type: 'sparkle', colors: ['#FFE066', '#FFF3A6', '#FFFFFF'], speed: 200, life: 0.5, size: 6 });
      sc.particles.floatText(z.x, z.y - 96, r.happy ? 'Bonked happy! 🌞' : 'BONK! 🍌', r.happy ? '#FFF3A6' : '#FFE066');
      if (r.happy) {
        // sent packing as a happy banana… and it drops a little thank-you
        this.bonks++;
        Audio.sfx('chime');
        if (this.bonks % 3 === 0) { Save.data.inventory.banana++; Save.write(); sc.particles.floatText(z.x, z.y - 120, '+1 🍌', '#FFE066'); }
        else { Economy.add(2); sc.particles.floatText(z.x, z.y - 120, '+2 🪙', '#FFE066'); }
      }
    }
    return r;
  }

  // ---------- 🐾 pets ----------
  updatePets(dt) {
    const sc = this.scene, p = this.player, g = this.g;
    let i = 0;
    this.safeT -= dt;
    const checkSafe = this.safeT <= 0;
    if (checkSafe) this.safeT = 0.4;
    for (const [id, pet] of Object.entries(this.s.pets)) {
      pet.t = (pet.t || Math.random() * 9) + dt;
      if (pet.state === 'scared') {
        const arrived = S.petRun(pet, dt);
        pet.fr = this.floorFor(pet.x, pet.fr);
        pet.y = G - pet.fr * TILE;
        if (arrived) pet.say = 0;
        continue;
      }
      if (pet.state === 'follow') {
        let f = this.followers.get(id);
        if (!f) { f = new Follower({ lag: 30, move: 'walk' }); f.snap(pet.x, pet.y ?? G - pet.fr * TILE); this.followers.set(id, f); }
        f.lag = 30 + i * 12; i++;
        f.update(dt, sc.trail, p);
        // left far behind (after waking up somewhere else)? catch up
        if (Math.abs(f.x - p.x) > 700) f.snap(p.x - p.facing * 60, p.y);
        pet.x = f.x; pet.y = f.y; pet.facing = f.facing; pet.anim = f.anim;
        pet.fr = Math.max(0, Math.round((G - pet.y) / TILE));
        if (checkSafe && S.safeSpot(g, BLOCKS, pet.x, pet.fr, this.lights, G) === 'house') this.petHome(id, pet, 'house');
        continue;
      }
      this.followers.delete(id);
      pet.fr = this.floorFor(pet.x, pet.fr);
      const ty = G - pet.fr * TILE;
      pet.y = pet.y == null ? ty : pet.y + (ty - pet.y) * Math.min(1, dt * 10);
      pet.anim = 'idle';
      if (checkSafe && pet.state === 'wait') { const where = S.safeSpot(g, BLOCKS, pet.x, pet.fr, this.lights, G); if (where) this.petHome(id, pet, where); }
      if (checkSafe && pet.state === 'home' && !S.safeSpot(g, BLOCKS, pet.x, pet.fr, this.lights, G)) pet.state = 'wait';
      // walk right up to a lost pet and it comes with you
      if (pet.state === 'lost' && Math.abs(pet.x - p.x) < 40 && Math.abs(pet.y - p.y) < 60) {
        pet.nearT = (pet.nearT || 0) + dt;
        if (pet.nearT > 0.5) { pet.nearT = 0; this.tapPet(id, pet); }
      } else pet.nearT = 0;
    }
  }

  // stand on the floor: drop down if the block underneath went, climb out if one was built on it
  floorFor(x, fr = 0) {
    const g = this.g, c = Math.floor(x / TILE);
    let r = Math.max(0, fr | 0);
    while (r < g.rows && S.solidAt(g, BLOCKS, c, r)) r++;
    while (r > 0 && !S.solidAt(g, BLOCKS, c, r - 1)) r--;
    return r;
  }

  tapPet(id, pet) {
    const name = this.petName(id, pet), r = S.petTap(pet);
    if (!r) return;
    if (pet.companion && r === 'follow') {
      // your own pet is back!
      const f = this.scene.pet;
      if (f) { f.captured = false; f.snap(this.player.x - 60, this.player.y); f.love = 1; }
      delete this.s.pets.companion;
      Audio.sfx('chime');
      toast(`💕 ${name} is back with you! Phew!`, 'good');
      return;
    }
    Audio.sfx(pet.companion ? 'chime' : PET_INFO[id]?.kind === 'puppy' ? 'bark' : 'meow');
    if (r === 'follow') toast(pet.rescued ? `💕 ${name} follows you again!` : `💕 ${name} will follow you! Take it somewhere safe: into a house 🏠, by a lamp 🏮 or in a fenced pen 🚧. Tap it to make it wait.`, 'good');
    if (r === 'wait') toast(`🐾 ${name} will wait here.`);
    this.scene.particles.add({ type: 'text', text: '💕', x: pet.x, y: pet.y - 40, vy: -60, life: 1, size: 18 });
  }

  petHome(id, pet, where) {
    const r = S.petSafe(pet, where);
    if (!r) return;
    this.followers.delete(id);
    const name = this.petName(id, pet), place = { house: 'inside your house 🏠', light: 'by the lamp light 🏮', fence: 'in the fenced pen 🚧' }[where];
    if (r === 'rescued') {
      Economy.add(25);
      Audio.sfx('fanfare');
      this.scene.particles.burst(pet.x, pet.y - 30, 24, { type: 'sparkle', colors: ['#FF8FC8', '#FFF3A6', '#7CE8A3'], speed: 200, life: 0.9, size: 7 });
      toast(`🐾 ${name} is rescued and safe ${place}! +25 🪙`, 'gold');
      this.goals();
      this.save();
    } else toast(`🐾 ${name} is safe ${place}.`, 'good');
  }

  petCaught(id, pet) {
    const name = this.petName(id, pet);
    this.followers.delete(id);
    S.petCaught(pet, this.scene.worldW);
    Audio.sfx('squawk');
    this.scene.particles.floatText(pet.x, pet.y - 60, 'Eek! 😱', '#FFFFFF');
    toast(`😱 A banana zombie scared ${name}! It ran away ${pet.runTo > pet.x ? '➡' : '⬅'}. Find it and bring it somewhere safe.`, 'bad');
  }

  companionCaught() {
    const f = this.scene.pet;
    if (!f || this.s.pets.companion) return;
    f.captured = true;
    const pet = this.s.pets.companion = { companion: true, petId: f.petId, state: 'lost', x: f.x, y: f.y, fr: Math.max(0, Math.round((G - f.y) / TILE)), rescued: true };
    this.petCaught('companion', pet);
  }

  onTap(wx, wy) {
    const p = this.player;
    // holding the bat: tap a zombie to bonk it
    if (this.batHeld) {
      const z = this.zombies.find(z => !z.happy && Math.hypot(wx - z.x, wy - (z.y - 36)) < 50);
      if (z) { p.facing = z.x >= p.x ? 1 : -1; this.strike(); return true; }
    }
    for (const [id, pet] of Object.entries(this.s.pets)) {
      if (pet.state === 'scared' || pet.y == null || Math.hypot(wx - pet.x, wy - (pet.y - 22)) > 40) continue;
      if (Math.abs(pet.x - p.x) > 320) { toast(`Walk closer to ${this.petName(id, pet)} 👣`); return true; }
      this.tapPet(id, pet);
      return true;
    }
    return false;
  }

  // ---------- 🛏️ beds, 🎁 chests, 🎯 goals ----------
  bedPlaced(c, r) {
    this.s.bed = { c, r };
    toast('🛏️ Bed placed! If the banana zombies get you, you wake up here.', 'good');
    this.save();
  }
  bedNear() {
    const g = this.g, p = this.player, c = g.col(p.x), r = g.row(p.y - 2);
    for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 0; dr++) if (g.get(c + dc, r + dr) === 'bed') return { c: c + dc, r: r + dr };
    return null;
  }
  sleep() {
    const b = this.bedNear(), sc = this.scene, p = this.player;
    if (!b) return;
    this.s.bed = b;
    if (!this.clock.night && this.clock.phase !== 'dusk') {
      Audio.sfx('yawn');
      toast("🛏️ Bed spot saved! 🌞 It's not bedtime yet, but you'll wake up here.", 'good');
      this.save();
      return;
    }
    const h = S.houseAt(this.g, BLOCKS, b.c, b.r);
    if (!h.ok) { Audio.sfx('oops'); toast(`😳 Too spooky to sleep out here! Your bed needs ${h.missing.map(k => HINT[k]).join(', ')}.`, 'bad'); return; }
    p.napping = true;
    Audio.sfx('yawn'); Audio.sfx('snore');
    toast('😴 Zzz… safe and cosy in your house. Goodnight!', 'good');
    sc.fadeTo(() => {
      p.napping = false;
      S.setTime(this.s, S.FADE + 2);
      this.clock = S.clockAt(this.s.time);
      this.morning();
    });
  }
  chestOpened(o) {
    if (!S.openChest(this.s, o.id)) return;
    const sc = this.scene;
    Economy.add(50);
    Audio.sfx('open'); Audio.sfx('coin');
    sc.particles.burst(o.x, o.y - 30, 30, { type: 'sparkle', colors: ['#FFE066', '#FFFFFF', '#FFC233'], speed: 240, life: 1, size: 8 });
    sc.particles.floatText(o.x, o.y - 70, '+50 🪙', '#FFE066');
    toast(`🎁 Treasure chest! +50 🪙 (${this.s.chests.length}/${S.CHESTS.length} found)`, 'gold');
    this.goals();
    this.save();
  }
  goals(quiet = false) {
    const done = S.checkGoals(this.s);
    for (const g of done) {
      Economy.add(g.reward);
      if (!quiet) { Audio.sfx('fanfare'); toast(`🎯 Goal done: ${g.icon} ${g.text}! +${g.reward} 🪙`, 'gold'); }
    }
    if (done.length && this.s.goals.length === S.GOALS.length && !quiet) setTimeout(() => toast('🏆 You finished every adventure in My Build World! Keep building!', 'gold'), 2600);
  }
  ate(n) {
    if (n < 10 || this.s.hearts >= this.maxHearts) return;
    S.heal(this.s, 1, this.maxHearts);
    this.scene.particles.floatText(this.player.x, this.player.y - 100, '+❤️ Yum!', '#FF8FA3');
  }
  setPeaceful(v = !this.s.peaceful) {
    this.s.peaceful = v;
    if (v) for (const z of this.zombies) if (!z.happy) z.happy = 0.01;
    Audio.sfx('boop');
    toast(v ? '😴 Peaceful nights ON: no banana zombies.' : '🧟 Peaceful nights OFF: banana zombies come out at night!');
    this.save();
    this.renderHud(true);
  }

  // test / debug hook: jump the clock (e.g. setTime(DAY_LEN) for night)
  setTime(t) {
    for (const ev of S.setTime(this.s, t)) this.onClock(ev);
    this.clock = S.clockAt(this.s.time);
    this.renderHud(true);
    return this.clock;
  }

  save() {
    this.saveT = 0;
    Save.data.buildSurvival = S.saveState(this.s);
    Save.write();
  }

  // ---------- drawing ----------
  drawWorld(ctx, camX, w) {
    const t = this.scene.world.t, p = this.player;
    for (const [id, pet] of Object.entries(this.s.pets)) {
      if (pet.y == null || pet.x < camX - 80 || pet.x > camX + w + 80) continue;
      this.drawOnePet(ctx, id, pet, t);
      const near = Math.abs(pet.x - p.x) < 600;
      if (pet.state === 'lost' && near) speech(ctx, pet.x, pet.y - 58, pet.companion ? 'Eek! Come get me! 🆘' : 'Help! 🆘');
      else if (pet.state === 'scared') text(ctx, '😱', pet.x, pet.y - 60, { size: 20, stroke: null });
      else if (pet.state === 'wait') text(ctx, '💤', pet.x + 14, pet.y - 56 + Math.sin(t * 2) * 3, { size: 15, stroke: null });
      else if (pet.state === 'home') text(ctx, '🏠', pet.x, pet.y - 58 + Math.sin(t * 2) * 2, { size: 14, stroke: null });
      if (pet.state !== 'lost' && near) text(ctx, this.petName(id, pet), pet.x, pet.y - (pet.state === 'follow' ? 54 : 74), { size: 12, width: 3 });
    }
    for (const z of this.zombies) {
      if (z.x < camX - 80 || z.x > camX + w + 80) continue;
      if (z.happy > 2) ctx.globalAlpha = Math.max(0, 1 - (z.happy - 2) * 2);
      drawBananaZombie(ctx, z.x, z.y, z.t, { facing: z.dir, happy: z.happy ? 1 : 0, slip: z.slip > 0, push: Math.abs(z.push) > 40, blocked: z.blockedT > 0.2 });
      ctx.globalAlpha = 1;
    }
    if (this.drops.length) {
      ctx.fillStyle = '#FFB33A'; ctx.strokeStyle = 'rgba(74,59,42,.6)'; ctx.lineWidth = 1.5;
      for (const d of this.drops) { ctx.beginPath(); ctx.arc(d.x, d.y, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    }
  }

  // the Banana Bat, in front of the hero (held, or mid-swing)
  drawFront(ctx) {
    const bat = this.batHeld || this.swing?.bat;
    if (!bat || this.fainted) return;
    const p = this.player, sw = this.swing, dir = sw ? sw.dir : (p.facing || 1);
    const k = sw ? Math.min(1, sw.t / 0.18) : 0;
    const ang = sw ? -1.5 + k * 2.4 : -0.5 + Math.sin(this.scene.world.t * 3) * 0.05;
    ctx.save();
    ctx.translate(p.x + dir * 14, p.y - 40);
    ctx.scale(dir, 1);
    if (sw && k < 1) {   // the whoosh arc
      ctx.strokeStyle = 'rgba(255,243,166,.7)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, 40, -1.5 - Math.PI / 2, ang - Math.PI / 2); ctx.stroke();
    }
    ctx.rotate(ang);
    const gold = bat === 'goldBat';
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#4A3B2A';
    ctx.fillStyle = '#8A6142'; ctx.beginPath(); ctx.roundRect(-3, -2, 6, 14, 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.quadraticCurveTo(-12, -22, -2, -42); ctx.quadraticCurveTo(12, -24, 5, 0); ctx.closePath();
    ctx.fillStyle = gold ? '#FFD23F' : '#FFE066'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8A6142'; ctx.beginPath(); ctx.arc(-2, -42, 2.5, 0, Math.PI * 2); ctx.fill();
    if (gold) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(1, -26, 2, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  drawOnePet(ctx, id, pet, t) {
    const o = { facing: pet.facing || 1, anim: pet.anim || (pet.state === 'scared' ? 'run' : 'idle'), happy: pet.state === 'home' };
    const x = pet.x, y = pet.y + (pet.state === 'scared' ? -Math.abs(Math.sin(t * 14)) * 8 : 0);
    if (pet.companion) return drawPet(ctx, pet.petId, x, y, t, { ...o, flying: true });
    switch (PET_INFO[id]?.kind) {
      case 'kitten': drawCharacter(ctx, KITTEN, { x, y, scale: 0.42, facing: o.facing, anim: o.anim, t }); break;
      case 'puppy': drawPuppy(ctx, x, y, t, o); break;
      case 'bunny': drawBunny(ctx, x, y, t, o); break;
      case 'hamster': drawHamster(ctx, x, y, t, { ...o, scale: 1.1 }); break;
    }
  }

  // ---------- the little survival HUD ----------
  mount() {
    const hud = document.getElementById('hud');
    this.node = el(`<div id="survival">
      <div class="sv-panel">
        <div class="sv-top"><span class="sv-hearts" aria-label="Hearts"></span><span class="sv-clock" title="Day and night"><b class="sv-sky">☀️</b><span class="sv-dial"><i></i></span><small class="sv-day"></small></span><span class="sv-pets" title="Pets safe"></span></div>
        <div class="sv-goals"><button class="sv-gh" data-a="goals"><span>🎯 Goals</span><small></small></button><ul class="sv-list"></ul>
          <p class="sv-tip"></p><div class="sv-btns"><button class="sv-mini" data-a="plan"></button><button class="sv-mini" data-a="peace"></button></div></div>
      </div>
      <button id="btn-squirt" class="act squirt" aria-label="Squirt juice">🧃<small>SQUIRT</small></button>
      <button id="btn-strike" class="act strike hidden" aria-label="Banana Strike">🍌<small>STRIKE</small></button>
    </div>`);
    hud.appendChild(this.node);
    if (this.s.goalsOpen == null) this.s.goalsOpen = innerHeight >= 500;   // small phones: folded until you tap it
    this.node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      e.stopPropagation();
      if (a === 'goals') { this.s.goalsOpen = !this.s.goalsOpen; Audio.sfx('click'); }
      if (a === 'plan') { this.s.plan = !this.s.plan; Audio.sfx('click'); toast(this.s.plan ? '📐 Starter House plan is showing in the meadow 🏡' : '📐 Plan hidden.'); }
      if (a === 'peace') this.setPeaceful();
      this.save();
      this.renderHud(true);
    });
    this.node.addEventListener('pointerdown', e => e.stopPropagation());
    this.node.querySelector('#btn-squirt').onclick = e => { e.stopPropagation(); this.squirt(); };
    this.node.querySelector('#btn-strike').onclick = e => { e.stopPropagation(); this.strike(); };
    this.renderHud(true);
  }

  renderHud(force = false) {
    if (!this.node) return;
    const s = this.s, c = this.clock, safe = S.petsSafe(s);
    const sky = c.night ? '🌙' : c.phase === 'dusk' ? '🌇' : c.phase === 'dawn' ? '🌅' : '☀️';
    const pct = Math.round(c.frac * 100);
    const gl = S.goalList(s);
    const held = this.batHeld, owned = this.scene.builder?.bat();
    const key = [held, owned, s.hearts, this.maxHearts, sky, pct, s.day, safe, s.goalsOpen, s.plan, s.peaceful, this.houseHint, gl.map(g => g.have + (g.done ? '!' : '')).join(',')].join('|');
    if (!force && key === this.hudKey) return;
    this.hudKey = key;
    const q = sel => this.node.querySelector(sel);
    q('.sv-hearts').textContent = '❤️'.repeat(s.hearts) + '🤍'.repeat(Math.max(0, this.maxHearts - s.hearts));
    q('.sv-hearts').classList.toggle('low', s.hearts <= 1);
    q('.sv-sky').textContent = sky;
    q('.sv-dial').classList.toggle('night', c.night);
    q('.sv-dial i').style.width = pct + '%';
    q('.sv-day').textContent = c.night ? `Night ${s.day}` : `Day ${s.day}`;
    q('.sv-pets').textContent = `🐾 Pets safe: ${safe}/${S.LOST_PETS.length}`;
    q('.sv-goals').classList.toggle('closed', !s.goalsOpen);
    q('.sv-gh small').textContent = `${gl.filter(g => g.done).length}/${gl.length} ${s.goalsOpen ? '▾' : '▸'}`;
    q('.sv-list').innerHTML = gl.map(g => `<li class="${g.done ? 'done' : ''}"><span>${g.done ? '✅' : g.icon}</span> ${g.text} <b>${g.have}/${g.need}</b>${g.id === 'house' && !g.done && this.houseHint ? `<em>${this.houseHint}</em>` : ''}</li>`).join('');
    q('#btn-strike').classList.toggle('hidden', !held);
    if (held) q('#btn-strike').firstChild.textContent = held === 'goldBat' ? '🌟' : '🍌';
    q('.sv-tip').textContent = owned ? (held ? '💡 Tap a zombie, press F or 🍌 STRIKE to bonk it happy!' : '💡 Pick your 🍌 bat in the blocks drawer to bonk zombies.') : '💡 Craft a 🍌 Banana Bat at the 🔨 workbench: 2 planks + 1 banana rock.';
    q('[data-a="plan"]').textContent = s.plan ? '📐 Plan: on' : '📐 Plan: off';
    q('[data-a="peace"]').textContent = s.peaceful ? '😴 Peaceful: ON' : '🧟 Zombies: on';
  }

  destroy() {
    clearTimeout(this.wakeTimer);
    removeEventListener('keydown', this.onKey);
    this.panel?.remove();
    this.node?.remove();
    if (this.s) this.save();
  }
}
