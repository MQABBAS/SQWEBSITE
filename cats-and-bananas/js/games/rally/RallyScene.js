// 🏁 Banana Hill Rally: drive over endless hills, collect coins and Banana Juice,
// do flips, and don't bonk your head! Upgrade your car in the garage between runs.
import { backLabel } from '../../hub/nav.js';
import { FAST } from '../../config.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { Input } from '../../core/Input.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { loadRally, R, vehicleDef, worldDef, upLevels, finishRun } from './Progress.js';
import { buildSpec, terrainFor, envFor, burnRate, seatOf, HERO_SCALE } from './Specs.js';
import { makeCar, stepCar, rightCar, carOk } from './Physics.js';
import { Stunts } from './Stunts.js';
import { Pickups, drawPickup } from './Pickups.js';
import { LOOK, drawSky, drawHills, drawGround, drawWeather } from './Worlds.js';
import { drawCar, drawCarPreview } from './Vehicle.js';
import { openGarage } from './Garage.js';
import { RallyHUD } from './RallyHUD.js';
import { PX_PER_M } from './Terrain.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { check as checkChallenges, active as activeChallenges, level as chalLevel, rewardFor, progress as chalProgress, allDone } from './Challenges.js';
import { resultsOffers } from '../../ui/AdOffers.js';

const DT = 1 / 120;
const START_X = 220;

export class RallyScene {
  constructor(game, data = {}) {
    this.game = game;
    this.data = data;
    this.t = 0;
    this.state = 'loading';
    this.particles = [];
    this.texts = [];
  }

  async enter() {
    await loadRally();
    if (this.exited) return;
    UI.hud(false);
    UI.clear();
    this.openGarage();
  }

  exit() {
    this.exited = true;
    Audio.engine(false);
    this.hud?.destroy();
    this.garage?.close();
    UI.clear();
  }

  // ---------- setting up a run ----------
  setup(worldId, vehicleId) {
    this.W = worldDef(worldId); this.V = vehicleDef(vehicleId);
    this.look = LOOK[worldId] || LOOK.meadow;
    this.spec = buildSpec(this.V, upLevels(vehicleId), { fuel: Save.data.pets.active === 'turbo' });
    this.spec.tank *= AgeMode.tune('rally').fuel || 1; // Little mode gets a bigger tank, Pro a smaller one
    { const tip = AgeMode.tune('rally').tip || 1; this.spec = { ...this.spec, kick: (this.spec.kick ?? 1) * tip, tilt: (this.spec.tilt ?? 0) * tip, air: this.spec.air * tip }; } // calmer for Little, wilder for Pro
    this.terrain = terrainFor(this.W);
    const w0 = this.spec.wheels[0];
    this.car = makeCar(this.spec, START_X, this.terrain.height(START_X) - (w0.ly + this.spec.rest + w0.r) - 2);
    this.env = envFor(this.W, this.terrain, () => this.onHead());
    this.env.onLava = () => { Audio.sfx('boing'); this.burst(this.car.x, this.car.y + 30, 18, ['#FF8A3D', '#FFE066'], 300); this.say('🔥 Hot hot HOT! Boing!'); };
    this.pick = new Pickups(this.terrain, START_X, { boostStars: !!this.spec.boost });
    this.stunts = new Stunts();
    this.fuel = this.spec.tank;
    this.coins = 0; this.flips = 0; this.maxX = START_X;
    this.progressT = 0; this.emptyT = 0; this.headCD = 0; this.acc = 0;
    this.particles = []; this.texts = [];
    this.dizzy = false; this.wasAir = 0;
    // run stats (for the results screen and 🎯 challenges)
    this.stats = { m: 0, coins: 0, flips: 0, bestFlip: 0, air: 0, wheelie: 0, crates: 0, bridges: 0, jumps: 0, pads: 0, springs: 0, landings: 0, kmh: 0, world: worldId };
    this.curF = null; this.chalT = 0; this.chalDone = []; this.holdWarned = 0;
    this.cam = { x: this.car.x - 240, y: this.car.y - 260, z: 1.2 };
  }

  back() {
    if (this.data.from === 'doodle') return this.game.go('doodle', { from: this.data.hubFrom || 'hub' });
    this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'map');
  }

  openGarage() {
    this.state = 'garage';
    Audio.engine(false);
    Audio.music('garage');
    this.hud?.destroy(); this.hud = null;
    this.setup(R().world, R().vehicle);
    this.garage = openGarage({
      onDrive: o => { this.garage = null; this.start(o); },
      onExit: () => { this.garage = null; this.back(); },
      onDoodle: () => { this.garage = null; this.game.go('doodle', { from: this.data.from === 'doodle' ? (this.data.hubFrom || 'hub') : (this.data.from || 'hub'), edit: R().vehicle === 'doodle' }); },
    });
  }

  start({ world, vehicle }) {
    this.setup(world, vehicle);
    this.run = { world, vehicle };
    this.rec = []; this.recT = 0; this.driveT = 0; this.ghost = loadGhost(world);
    this.state = 'countdown'; this.paid = 0; this.counted = null; this.revived = false;
    this.count = FAST ? 0.3 : 2.4;
    this.hud = new RallyHUD({
      boost: !!this.spec.boost, best: R().best[world] || 0,
      onPause: () => this.pause(),
      onEnd: () => this.end('stuck'),
    });
    Audio.music(this.W.music);
    Audio.engine(true);
  }

  say(text, kind) { this.hud?.say(text, kind); }

  // ---------- the driver's head touched the ground ----------
  onHead() {
    if (this.state !== 'drive' || this.headCD > 0) return;
    if (Save.data.settings.calmMode) {
      // calm mode: no crash, just pop back onto the wheels
      this.headCD = 1.2;
      rightCar(this.car, this.terrain);
      this.fuel = Math.max(0, this.fuel - this.spec.tank * 0.1);
      Audio.sfx('boing');
      this.say('🙃 Oopsie! Back on your wheels!');
      return;
    }
    this.state = 'ending';
    this.dizzy = true;
    Audio.sfx('bonk');
    Audio.engine(false);
    this.say('💫 BONK!', 'bad');
    setTimeout(() => !this.exited && this.state === 'ending' && this.end('bonk'), FAST ? 300 : 1600);
  }

  // ---------- every frame ----------
  update(dt) {
    this.t += dt;
    if (this.state === 'loading' || !this.car) return;
    // the garage shows the world and car you have picked
    if (this.state === 'garage' && (R().world !== this.W.id || R().vehicle !== this.V.id)) this.setup(R().world, R().vehicle);
    if (Input.consume('pause') && (this.state === 'drive' || this.state === 'countdown')) this.pause();
    if (this.state === 'paused' || this.state === 'results') { this.updateParticles(dt); return; }

    const hudIn = this.hud?.input || {};
    const driving = this.state === 'drive';
    const gasDown = driving && (hudIn.gas || Input.dir.right);
    const brakeDown = driving && (hudIn.brake || Input.dir.left);
    const boostDown = driving && !!this.spec.boost && (hudIn.boost || Input.dir.up) && this.fuel > 0;
    const input = {
      gas: gasDown && this.fuel > 0 ? 1 : 0,
      brake: brakeDown ? 1 : 0,
      boost: boostDown,
    };
    if (this.state === 'countdown') {
      const before = Math.ceil(this.count);
      this.count -= dt;
      if (Math.ceil(this.count) !== before && this.count > 0) Audio.sfx('boop');
      if (this.count <= 0) { this.state = 'drive'; Audio.sfx('fanfare'); this.say('🏁 GO!'); }
    }

    // physics, in small fixed steps so it behaves the same on every device
    this.acc = Math.min(this.acc + dt, DT * 10);
    while (this.acc >= DT) {
      stepCar(this.car, this.state === 'garage' ? {} : input, DT, this.env);
      if (!carOk(this.car)) rightCar(this.car, this.terrain);
      this.acc -= DT;
    }
    if (this.headCD > 0) this.headCD -= dt;
    const c = this.car;
    // 👻 record this run (8 times a second) so a new best becomes your ghost
    if (this.state === 'drive' && this.rec) { this.driveT += dt; this.recT -= dt; if (this.recT <= 0 && this.rec.length < 24000) { this.recT = 0.125; this.rec.push(Math.round(c.x), Math.round(c.y), Math.round(c.a * 100)); } }

    if (driving) {
      // holding the gas a long time lifts the nose more and more: warn once a run
      // the 3.5 s gas rule: warn just before the nose starts to lift (a few times a run at most)
      const lim = c.holdLimit || 3.5;
      if ((c.gasT || 0) > lim - 0.7 && !this.saidHold && this.holdWarned < 3) { this.saidHold = true; this.holdWarned++; this.say('⚠️ Nose going up! Let go of gas a moment', 'bad'); }
      if ((c.gasT || 0) < 0.2) this.saidHold = false;
      this.trackRun(dt);
      // fuel
      this.fuel = Math.max(0, this.fuel - burnRate(this.spec, input.gas, input.boost) * dt);
      if (this.fuel <= 0) {
        if (!this.saidEmpty) { this.saidEmpty = true; this.say('🧃 Out of Banana Juice!', 'bad'); }
        this.emptyT = Math.abs(c.vx) < 25 ? this.emptyT + dt : 0;
        if (this.emptyT > 1.6) this.end('fuel');
      } else this.saidEmpty = false;
      // progress (and the "stuck?" button)
      if (c.x > this.maxX + 2) { this.maxX = c.x; this.progressT = 0; } else this.progressT += dt;
      if (input.boost && Math.random() < 0.5) Audio.sfx('boost');
      // tricks!
      for (const ev of this.stunts.step(c, dt)) this.onStunt(ev);
      this.collect();
    }
    // landing thump
    if (c.touching === 0) this.wasAir += dt;
    else {
      if (this.wasAir > 0.45) { Audio.sfx('landing'); this.burst(c.x, c.y + 30, 10, [this.look.dust], 160); }
      if (driving && this.wasAir > 0.6 && !c.headHit) {
        this.stats.air = Math.max(this.stats.air, Math.round(this.wasAir * 10) / 10);
        // ✨ a perfect landing: both wheels down at the same angle as the ground
        const ga = Math.atan2(this.terrain.height(c.x + 30) - this.terrain.height(c.x - 30), 60);
        if (Math.abs(c.a - ga) < 0.2 && c.touching >= 2) { this.stats.landings++; this.coins += 15; this.float(c.x, c.y - 80, '✨ Perfect landing! +15', '#B9F3C8'); Audio.sfx('chime'); }
      }
      this.wasAir = 0;
    }

    // dust from the wheels
    for (const w of c.wheels) {
      if (w.touch && (Math.abs(w.om * w.r - c.vx) > 140 || (Math.abs(c.vx) > 300 && Math.random() < 0.3)) && Math.random() < 0.6) {
        const mud = this.terrain.surface(w.x) === 'mud';
        this.particles.push({ x: w.x - Math.sign(c.vx || 1) * w.r * 0.6, y: w.y + w.r * 0.7, vx: -c.vx * 0.15 + (Math.random() - 0.5) * 60, vy: -60 - Math.random() * (mud ? 160 : 60), life: 0.6, max: 0.6, r: 4 + Math.random() * 4, col: mud ? '#6B4A2E' : this.look.dust, g: mud ? 500 : 0 });
      }
    }
    if (input.boost) this.particles.push({ x: c.x - Math.cos(c.a) * (this.spec.w / 2 + 30), y: c.y - Math.sin(c.a) * (this.spec.w / 2 + 30), vx: -Math.cos(c.a) * 200, vy: -Math.sin(c.a) * 200, life: 0.35, max: 0.35, r: 6, col: '#FFB347' });
    this.updateParticles(dt);

    // engine sound follows the wheels
    const om = c.wheels.reduce((s, w) => s + Math.abs(w.om), 0) / c.wheels.length;
    Audio.engineRpm(Math.min(1, om / this.spec.maxW), input.gas);

    // camera: look ahead when fast, zoom out a little in the air
    const W = this.game.view.w, H = this.game.view.h;
    const zT = Math.max(0.92, 1.2 - Math.min(0.16, Math.abs(c.vx) / 5000) - (c.touching === 0 ? 0.1 : 0));
    this.cam.z += (zT - this.cam.z) * Math.min(1, dt * 1.5);
    const z = this.cam.z;
    const tx = c.x - (W / z) * 0.32 + Math.max(-60, Math.min(180, c.vx * 0.25));
    const ty = c.y - (H / z) * 0.56;
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 5);
    this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 4);

    if (this.hud) this.hud.set({ fuel: this.fuel / this.spec.tank, m: this.metres(), coins: this.coins, stuck: driving && this.progressT > 8, hold: driving && input.gas ? Math.min(1, (c.gasT || 0) / (c.holdLimit || 3.5)) : 0 });
  }

  metres() { return Math.max(0, Math.floor((this.maxX - START_X) / PX_PER_M)); }

  onStunt(ev) {
    const c = this.car;
    if (ev.kind === 'flip') {
      this.flips += ev.n; this.stats.flips += ev.n; this.stats.bestFlip = Math.max(this.stats.bestFlip, ev.n);
      const v = 25 * ev.n * ev.n;
      this.coins += v;
      Audio.sfx('flip');
      this.say(`🤸 ${ev.n > 1 ? ev.n + 'x ' : ''}${ev.back ? 'Back' : 'Front'} flip! +${v} 🪙`, 'gold');
      this.burst(c.x, c.y - 40, 26, ['#FF6B8B', '#FFD84D', '#7FD17A', '#8EC5FF'], 260);
    } else if (ev.kind === 'air') {
      const v = Math.round(ev.secs * 8);
      this.coins += v;
      this.float(c.x, c.y - 70, `✈️ Big air! +${v}`, '#8EC5FF');
    } else if (ev.kind === 'wheelie') {
      this.coins += 10;
      this.float(c.x, c.y - 70, '🦄 Wheelie! +10', '#FFB3C7');
    }
  }

  // 📊 bridges crossed, jumps flown, top speed, wheelies, and 🎯 challenges
  trackRun(dt) {
    const c = this.car, st = this.stats;
    st.kmh = Math.max(st.kmh, Math.round(Math.max(0, c.vx) / PX_PER_M * 3.6));
    st.wheelie = Math.max(st.wheelie, Math.round((this.stunts.wheelie || 0) * 10) / 10);
    const f = this.terrain.featureAt(c.x);
    if (f && f !== this.curF && ['bridge', 'rope', 'ramp'].includes(f.type)) { this.curF = f; this.curAir = false; }
    if (this.curF) {
      if (c.touching === 0) this.curAir = true;
      if (c.x > this.curF.x1 + 10) {
        const F = this.curF; this.curF = null;
        if (F.type === 'ramp' && this.curAir) { st.jumps++; this.coins += 15; this.float(c.x, c.y - 90, '🦘 Big jump! +15', '#FFB347'); }
        if (F.type === 'bridge' || F.type === 'rope') { st.bridges++; this.coins += 10; this.float(c.x, c.y - 90, `${F.type === 'rope' ? '🌉 Rope bridge' : '🌉 Bridge'} crossed! +10`, '#8EC5FF'); }
      } else if (c.x < this.curF.x0 - 40) this.curF = null;
    }
    this.chalT -= dt;
    if (this.chalT > 0) return;
    this.chalT = 0.3;
    st.m = this.metres(); st.coins = this.coins;
    const S = R(); S.chal ||= { done: [] };
    const lv = chalLevel(S.chal.done);
    for (const ch of checkChallenges(S.chal.done, st)) {
      const v = rewardFor(ch);
      Economy.add(v);
      this.chalDone.push({ ...ch, v });
      Audio.sfx('fanfare');
      this.say(`🎯 Challenge done! ${ch.text} +${v} 🪙`, 'gold');
      this.burst(c.x, c.y - 60, 30, ['#FFD84D', '#7FD17A', '#FF6B8B', '#8EC5FF'], 300);
    }
    if (chalLevel(S.chal.done) > lv) setTimeout(() => this.say(`⭐ Challenge Level ${chalLevel(S.chal.done)}!`, 'gold'), 1700);
    if (this.chalDone.length) Save.write();
    this.hud?.goals(activeChallenges(S.chal.done).map(ch => ({ text: ch.text, p: chalProgress(ch, st) })), chalLevel(S.chal.done), allDone(S.chal.done));
  }

  collect() {
    const c = this.car;
    const pts = [[c.x, c.y, 50], ...c.wheels.map(w => [w.x, w.y, w.r + 14]), [c.x + Math.cos(c.a) * this.spec.head.lx - Math.sin(c.a) * this.spec.head.ly, c.y + Math.sin(c.a) * this.spec.head.lx + Math.cos(c.a) * this.spec.head.ly, 24]];
    for (const p of this.pick.visible(c.x - 160, c.x + 160)) {
      if (p.kind === 'flag') {
        if (c.x < p.x || this.pick.taken.has(p.id)) continue; // each flag pays once, even if you reverse past it
        this.pick.taken.add(p.id);
        this.coins += 10;
        Audio.sfx('chime');
        this.say(`🏁 ${p.m} m! +10 🪙`);
        continue;
      }
      if (p.kind === 'pad' || p.kind === 'spring') {
        if (!c.wheels.some(w => w.touch && Math.abs(w.x - p.x) < (p.kind === 'pad' ? 36 : 30))) continue;
        this.pick.taken.add(p.id);
        if (p.kind === 'pad') {
          // ⏩ zoom! a push along the road
          const a = p.a || 0, k = 420;
          c.vx += Math.cos(a) * k; c.vy += Math.sin(a) * k;
          for (const w of c.wheels) { w.vx += Math.cos(a) * k; w.vy += Math.sin(a) * k; w.om = Math.max(w.om, (c.vx) / w.r); }
          this.stats.pads++; Audio.sfx('boost'); this.float(p.x, p.y - 40, '⏩ ZOOM!', '#FFB347');
          this.burst(p.x, p.y - 6, 12, ['#FFB347', '#FFE066'], 200);
        } else {
          // 🍄 boing! up into the air
          c.vy = Math.min(c.vy, -760); c.vx += 60;
          for (const w of c.wheels) { w.vy = Math.min(w.vy, -760); w.vx += 60; }
          this.stats.springs++; Audio.sfx('boing'); this.float(p.x, p.y - 50, '🍄 BOING!', '#FF6B8B');
        }
        continue;
      }
      const py = p.kind === 'crate' ? p.y - 17 : p.y;
      if (!pts.some(([x, y, r]) => (x - p.x) ** 2 + (y - py) ** 2 < (r + 12) ** 2)) continue;
      if (p.kind === 'crate') {
        // 📦 smash! a few coins inside, and it slows you a tiny bit
        this.pick.taken.add(p.id);
        this.coins += 3; this.stats.crates++;
        c.vx *= 0.92; for (const w of c.wheels) w.vx *= 0.92;
        Audio.sfx('crunch'); this.float(p.x, py - 20, '📦 +3', '#FFD84D');
        this.burst(p.x, py, 14, ['#C98E5B', '#8E5E35', '#FFD84D'], 240);
        continue;
      }
      this.pick.taken.add(p.id);
      if (p.kind === 'coin') { this.coins += p.v; Audio.sfx('coin'); this.float(p.x, p.y - 10, `+${p.v}`, '#FFD84D'); }
      if (p.kind === 'fuel') { this.fuel = this.spec.tank; Audio.sfx('fuel'); this.say('🧃 Banana Juice! Tank full!', 'good'); this.burst(p.x, p.y, 14, ['#FFD84D', '#FFFFFF'], 200); }
      if (p.kind === 'boost') { this.fuel = Math.min(this.spec.tank, this.fuel + this.spec.tank * 0.15); Audio.sfx('powerup'); this.float(p.x, p.y - 10, '🔥 +juice', '#FF8A3D'); }
    }
  }

  burst(x, y, n, cols, sp) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = sp * (0.4 + Math.random() * 0.6);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - sp * 0.4, life: 0.9, max: 0.9, r: 3 + Math.random() * 4, col: cols[i % cols.length], g: 500 });
    }
  }
  float(x, y, text, col) { this.texts.push({ x, y, text, col, life: 1.1 }); }
  updateParticles(dt) {
    for (const p of this.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 80) * dt; }
    if (this.particles.length > 260) this.particles.splice(0, this.particles.length - 260);
    this.particles = this.particles.filter(p => p.life > 0);
    for (const tx of this.texts) { tx.life -= dt; tx.y -= 40 * dt; }
    this.texts = this.texts.filter(tx => tx.life > 0);
  }

  // ---------- pause / end ----------
  pause() {
    if (this.state !== 'drive' && this.state !== 'countdown') return;
    const resume = this.state;
    this.state = 'paused';
    Audio.engine(false);
    this.hud?.show(false);
    const node = el(`<div class="screen overlay"><div class="panel center rally-pause"><h2>⏸ Paused</h2><div class="spacer"></div>
      <div class="row col"><button class="btn green" data-a="resume">▶ Keep driving</button><button class="btn" data-a="restart">🔁 Start again</button><button class="btn ghost" data-a="end">🏳️ End this run</button></div></div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      UI.close(node); Audio.sfx('boop');
      if (a === 'resume') { this.state = resume; this.hud?.show(true); Audio.engine(true); }
      if (a === 'restart') { this.hud?.destroy(); this.start(this.run); }
      if (a === 'end') { this.state = 'drive'; this.end('quit'); }
    });
    UI.overlay(node);
  }

  end(reason) {
    if (this.state === 'results') return;
    this.state = 'results';
    Audio.engine(false);
    this.hud?.show(false);
    const m = this.metres();
    const fresh = this.coins - (this.paid || 0);   // after a "📺 Keep going", only the new coins
    if (fresh > 0) Economy.add(fresh);
    this.paid = this.coins;
    const res = finishRun({ ...this.run, m, flips: this.flips, counted: this.counted });
    this.counted = { m, flips: this.flips };
    if (res.newBest && this.rec?.length > 6) saveGhost(this.run.world, this.run.vehicle, this.rec);
    Audio.sfx(res.newBest ? 'fanfare' : 'chime');
    const title = { bonk: '💫 Bonk!', fuel: '🧃 Out of Banana Juice!', stuck: '🏳️ Run over', quit: '🏁 Run over' }[reason] || '🏁 Run over';
    const node = el(`<div class="screen overlay"><div class="panel center rally-results">
      <h2>${title}</h2>
      <div class="r-big">${m} m</div>
      ${res.newBest ? '<div class="tag best">⭐ NEW BEST! ⭐</div>' : `<p class="muted">Best in ${esc(this.W.name)}: ${R().best[this.run.world] || 0} m</p>`}
      <p class="r-stats">🪙 +${this.coins} &nbsp; 🤸 ${this.flips} flip${this.flips === 1 ? '' : 's'}</p>
      <p class="r-more">${[['📦', this.stats.crates, 'crates'], ['🌉', this.stats.bridges, 'bridges'], ['🦘', this.stats.jumps, 'jumps'], ['✨', this.stats.landings, 'perfect landings'], ['✈️', this.stats.air, 's best air'], ['💨', this.stats.kmh, 'km/h top speed']].filter(([, n]) => n > 0).map(([i, n, t]) => `<span>${i} ${n} ${t}</span>`).join('')}</p>
      ${this.chalDone.map(ch => `<p class="r-reward">🎯 ${esc(ch.text)} +${ch.v} 🪙</p>`).join('')}
      ${res.unlocked.map(w => `<p class="r-reward">🎉 New world open: ${w.icon} ${esc(w.name)}!</p>`).join('')}
      ${res.rewards.map(r => `<p class="r-reward">${esc(r)}</p>`).join('')}
      <div class="row"><button class="btn green" data-a="again">🔁 Drive again</button><button class="btn" data-a="garage">🔧 Garage</button><button class="btn ghost" data-a="map">${backLabel(this.data.from)}</button></div>
    </div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      UI.close(node); Audio.sfx('boop');
      this.hud?.destroy(); this.hud = null;
      if (a === 'again') this.start(this.run);
      if (a === 'garage') this.openGarage();
      if (a === 'map') this.back();
    });
    // 📺 optional: double the coins, or (out of juice, once a run) refill and keep driving
    resultsOffers(node, { coins: fresh, revive: reason === 'fuel' && !this.revived ? { label: 'Keep going! Refill your juice', go: () => this.revive() } : null });
    setTimeout(() => !this.exited && UI.overlay(node), FAST ? 50 : 500);
  }
  // 📺 a watched video refills the tank: carry on from where you stopped
  revive() {
    this.revived = true; this.fuel = this.spec.tank; this.emptyT = 0; this.saidEmpty = false; this.progressT = 0;
    this.state = 'drive'; this.hud?.show(true); Audio.engine(true); Audio.music(this.W.music);
    this.say('🧃 Tank full! Keep going!', 'good');
  }

  // ---------- drawing ----------
  // 👻 your best run, driving alongside you (see-through)
  drawGhost(ctx, t) {
    const g = this.ghost; if (!g || !this.driveT || this.state === 'garage') return;
    const i = Math.min(g.pts.length / 3 - 1, Math.floor(this.driveT * 8)), k = i * 3, P = g.pts;
    if (i < 0 || this.driveT * 8 > P.length / 3 + 16) return;
    const f = this.driveT * 8 - i, n = Math.min(P.length - 3, k + 3);
    const x = P[k] + (P[n] - P[k]) * f, y = P[k + 1] + (P[n + 1] - P[k + 1]) * f, a = (P[k + 2] + (P[n + 2] - P[k + 2]) * f) / 100;
    ctx.save(); ctx.globalAlpha = 0.35; ctx.translate(x, y); ctx.rotate(a);
    const seat = seatOf(g.def);
    drawCarPreview(ctx, g.def, 0, 0, { t, hero: Save.data.hero, cos: {}, seat, head: { lx: seat[0] + 16 * HERO_SCALE, ly: seat[1] - 54 * HERO_SCALE } });
    ctx.rotate(-a); ctx.globalAlpha = 0.8; ctx.font = 'bold 15px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#3B2A1E'; ctx.lineWidth = 3;
    ctx.strokeText('👻 your best', 0, -70); ctx.fillText('👻 your best', 0, -70); ctx.restore();
  }

  draw(ctx) {
    const W = this.game.view.w, H = this.game.view.h;
    if (!this.car) { ctx.fillStyle = '#8FD3FF'; ctx.fillRect(0, 0, W, H); return; }
    const look = this.look, cam = this.cam, z = cam.z, t = this.t;
    drawSky(ctx, look, W, H, t, cam.x);
    drawHills(ctx, look, W, H, cam.x, cam.y, this.terrain.seed);
    ctx.save();
    ctx.scale(z, z);
    ctx.translate(-cam.x, -cam.y);
    const x0 = cam.x - 40, x1 = cam.x + W / z + 40;
    drawGround(ctx, look, this.terrain, x0, x1, cam.y + H / z + 60, t);
    // start line
    if (x0 < START_X + 100) {
      const y = this.terrain.height(START_X - 60);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#fff' : '#3B2A1E'; ctx.fillRect(START_X - 70 + j * 8, y - 72 + i * 9, 8, 9); }
      ctx.fillStyle = '#fff'; ctx.fillRect(START_X - 72, y - 72, 3, 72);
    }
    for (const p of this.pick.visible(x0, x1)) drawPickup(ctx, p, t);
    this.drawGhost(ctx, t);
    drawCar(ctx, this.car, this.V, {
      hero: Save.data.hero, cos: Save.data.cosmetics.equipped, pet: Save.data.pets.active, t,
      gas: this.hud?.input.gas || Input.dir.right, boost: this.state === 'drive' && !!this.spec.boost && (this.hud?.input.boost || Input.dir.up) && this.fuel > 0, dizzy: this.dizzy,
    });
    for (const p of this.particles) { ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.font = 'bold 18px Fredoka, Nunito, sans-serif';
    for (const tx of this.texts) { ctx.globalAlpha = Math.min(1, tx.life * 2); ctx.lineWidth = 4; ctx.strokeStyle = '#3B2A1E'; ctx.strokeText(tx.text, tx.x, tx.y); ctx.fillStyle = tx.col; ctx.fillText(tx.text, tx.x, tx.y); }
    ctx.globalAlpha = 1;
    ctx.restore();
    drawWeather(ctx, look, W, H, t, cam.x);
    // 3, 2, 1, GO!
    if (this.state === 'countdown') {
      const n = Math.ceil(this.count);
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const k = 1 + (this.count % 1) * 0.4;
      ctx.translate(W / 2, H * 0.38); ctx.scale(k, k);
      ctx.font = 'bold 90px Fredoka, Nunito, sans-serif'; ctx.lineWidth = 10; ctx.strokeStyle = '#3B2A1E'; ctx.strokeText(n, 0, 0);
      ctx.fillStyle = '#FFD84D'; ctx.fillText(n, 0, 0);
      ctx.restore();
    }
    // a little arrow to the next juice can when running low
    if (this.state === 'drive' && this.fuel / this.spec.tank < 0.35) {
      const nf = this.pick.nextFuel(this.car.x);
      if (nf) {
        const d = Math.round((nf - this.car.x) / PX_PER_M);
        ctx.save(); ctx.font = 'bold 18px Fredoka, Nunito, sans-serif'; ctx.textAlign = 'right';
        ctx.lineWidth = 4; ctx.strokeStyle = '#3B2A1E'; ctx.strokeText(`🧃 juice in ${d} m ▶`, W - 16, 96);
        ctx.fillStyle = '#FFE066'; ctx.fillText(`🧃 juice in ${d} m ▶`, W - 16, 96); ctx.restore();
      }
    }
  }
}

// 👻 ghosts live in their own storage slot (not in the main save, so saves stay small)
const ghostKey = world => `cb-rally-ghost-${Save.activeId}-${world}`;
function loadGhost(world) {
  try { const g = JSON.parse(localStorage.getItem(ghostKey(world))); if (!g?.pts?.length) return null; return { ...g, def: vehicleDef(g.v) }; } catch { return null; }
}
function saveGhost(world, v, pts) { try { localStorage.setItem(ghostKey(world), JSON.stringify({ v, pts })); } catch { /* storage full: no ghost */ } }
