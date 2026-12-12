import { CONFIG, FAST } from '../config.js';
import { Events } from '../core/EventBus.js';
import { Audio } from '../core/Audio.js';
import { Save } from '../core/Save.js';
import { Data } from '../core/Assets.js';
import { Economy } from './EconomySystem.js';
import { Powers } from './PowerSystem.js';
import { Pets } from './PetSystem.js';
import { toast } from '../ui/Toast.js';

// Runs a level's tasks (from JSON) one after another.
// Task types: timer, collect, talk, useItem, reach, action, usePower, minigame.
// Any task can have startDialogue / endDialogue and a grant:
//   { item, hearts, power, pet, friend, coins }.
export class TaskSystem {
  constructor(level, scene) {
    this.tasks = level.tasks;
    this.scene = scene;
    this.i = -1;
    this.progress = 0;
    this.elapsed = 0;
    this.busy = false;
    this.done = false;
    this.unsub = [
      Events.on('item:collected', d => this.match('collect', t => t.item === d.item)),
      Events.on('npc:talked', d => this.match('talk', t => t.npc === d.id)),
      Events.on('item:used', d => this.match('useItem', t => t.item === d.item && t.action === d.action)),
      Events.on('player:action', d => this.match('action', t => t.action === d.action && (!t.near || t.near === d.near))),
      Events.on('power:used', d => this.match('usePower', t => t.power === d.power && (!t.target || t.target === d.target) && (!t.targetType || t.targetType === d.type))),
    ];
  }

  get current() { return this.tasks[this.i]; }

  match(type, test) {
    const t = this.current;
    if (!t || this.busy || t.type !== type || !test(t)) return;
    if (t.count > 1 || type === 'collect') {
      this.progress++;
      this.scene.hud.setTask(this.text(), { pop: true });
      if (this.progress < (t.count || 1)) return;
    }
    this.complete();
  }

  async next() {
    // never start a new task in the middle of an alien attack
    if (this.scene.event) {
      this.busy = true;
      while (this.scene.event && !this.scene.exited) await new Promise(r => setTimeout(r, 250));
      if (this.scene.exited) return;
      this.busy = false;
    }
    this.i++;
    this.progress = 0;
    this.elapsed = 0;
    const t = this.current;
    if (!t) { this.done = true; Events.emit('level:complete'); return; }
    this.busy = true;
    this.scene.hud.setTask(this.text(), { pop: true });
    Events.emit('task:started', t);
    if (t.startDialogue) await this.scene.say(t.startDialogue);
    if (this.scene.exited) return;
    this.busy = false;
    this.scene.onTaskStart?.(t);
  }

  async complete() {
    const t = this.current;
    if (!t || this.busy) return;
    this.busy = true;
    this.scene.hud.showExplore(false);
    Economy.add(CONFIG.COINS_PER_TASK);
    Audio.sfx('chime');
    toast(`✅ Task done! +${CONFIG.COINS_PER_TASK} 🪙`, 'gold');
    this.scene.hud.taskDone();
    Events.emit('task:complete', t);
    this.scene.checkpoint?.();
    this.scene.onTaskEnd?.(t);
    if (t.endDialogue) await this.scene.say(t.endDialogue);
    if (this.scene.exited) return;
    this.applyGrant(t.grant);
    Save.write();
    this.busy = false;
    await this.next();
  }

  applyGrant(g) {
    if (!g) return;
    const s = Save.data;
    if (g.item) {
      s.inventory[g.item] = (s.inventory[g.item] || 0) + (g.amount || 1);
      toast(`You got: ${{ onion: '🧅 Onion', banana: '🍌 Banana', water: '🧃 Water' }[g.item] || g.item}${g.amount > 1 ? ` ×${g.amount}` : ''}!`, 'good');
    }
    if (g.coins) Economy.add(g.coins);
    if (g.hearts) { Economy.addHearts(g.hearts); toast(`+${g.hearts} ❤️ Kindness heart${g.hearts > 1 ? 's' : ''}!`, 'good'); }
    if (g.power) {
      const fresh = !Powers.unlocked(g.power);
      Powers.unlock(g.power);
      Audio.sfx('powerup');
      const p = Data.powers[g.power];
      if (fresh) toast(`${p.icon} ${p.name.toUpperCase()} POWER unlocked! Tap ✨`, 'gold');
      this.scene.onPowerUnlocked?.(g.power);
    }
    if (g.pet) { Pets.give(g.pet); this.scene.onPetChanged?.(); }
    for (const f of [].concat(g.friend || [])) if (!s.friends.includes(f)) s.friends.push(f);
  }

  // how much of the level the hero has walked through (1 = enough to finish exploring)
  exploredFrac() {
    const sc = this.scene, e = sc.explored, t = this.current;
    if (!e || !sc.worldW) return 0;
    return (e.max - e.min) / (sc.worldW * (t?.exploreFrac || 0.7));
  }

  // the "Done exploring ▶" button
  skipTimer() {
    const t = this.current;
    if (!t || t.type !== 'timer' || this.busy) return;
    this.complete();
  }

  update(dt) {
    const t = this.current;
    if (!t || this.busy) return;
    if (t.type === 'timer') {
      this.elapsed += dt;
      this.scene.hud.setTask(this.text());
      // no need to wait for 0: explore most of the level, or tap "Done exploring"
      this.scene.hud.showExplore(this.elapsed >= (FAST ? 1 : 15));
      if (this.exploredFrac() >= 1) {
        toast('🗺️ You explored everything! Great job!', 'good');
        this.complete();
      } else if (this.elapsed >= t.seconds * CONFIG.TIMER_SCALE) this.complete();
    } else if (t.type === 'reach') {
      const o = this.scene.world.find(t.target);
      const p = this.scene.player;
      if (o && Math.abs(p.x - o.x) < (t.radius || 60) && Math.abs(p.y - o.y) < (t.yRadius || 60)) this.complete();
    }
  }

  text() {
    const t = this.current;
    if (!t) return '';
    const label = this.scene.fill ? this.scene.fill(t.text) : t.text;
    if (t.type === 'timer') {
      const left = Math.max(0, Math.ceil(t.seconds * CONFIG.TIMER_SCALE - this.elapsed));
      const pct = Math.min(99, Math.round(this.exploredFrac() * 100));
      return `${label} — ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} · 🗺️ ${pct}%`;
    }
    if (t.type === 'collect' || (t.count > 1 && t.type !== 'minigame')) return `${label} (${this.progress}/${t.count})`;
    return label;
  }

  destroy() { this.unsub.forEach(u => u()); }
}
