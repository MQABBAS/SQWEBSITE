import { CONFIG } from '../config.js';
import { Events } from '../core/EventBus.js';
import { Audio } from '../core/Audio.js';
import { Save } from '../core/Save.js';
import { Economy } from './EconomySystem.js';
import { Powers } from './PowerSystem.js';
import { toast } from '../ui/Toast.js';

// Runs a level's tasks (from JSON) one after another.
// Task types: timer, collect, talk, useItem, reach, action, usePower, minigame.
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
      Events.on('item:collected', d => this.match('collect', t => t.item === d.item, true)),
      Events.on('npc:talked', d => this.match('talk', t => t.npc === d.id)),
      Events.on('item:used', d => this.match('useItem', t => t.item === d.item && t.action === d.action)),
      Events.on('player:action', d => this.match('action', t => t.action === d.action && (!t.near || t.near === d.near))),
      Events.on('power:used', d => this.match('usePower', t => t.power === d.power && (!t.target || t.target === d.target))),
    ];
  }

  get current() { return this.tasks[this.i]; }

  match(type, test, counts = false) {
    const t = this.current;
    if (!t || this.busy || t.type !== type || !test(t)) return;
    if (counts) {
      this.progress++;
      this.scene.hud.setTask(this.text(), { pop: true });
      if (this.progress < (t.count || 1)) return;
    }
    this.complete();
  }

  async next() {
    this.i++;
    this.progress = 0;
    this.elapsed = 0;
    const t = this.current;
    if (!t) { this.done = true; Events.emit('level:complete'); return; }
    this.busy = true;
    this.scene.hud.setTask(this.text(), { pop: true });
    Events.emit('task:started', t);
    if (t.startDialogue) await this.scene.say(t.startDialogue);
    this.busy = false;
    this.scene.onTaskStart?.(t);
  }

  async complete() {
    const t = this.current;
    if (!t || this.busy) return;
    this.busy = true;
    Economy.add(CONFIG.COINS_PER_TASK);
    Audio.sfx('chime');
    toast(`✅ Task done! +${CONFIG.COINS_PER_TASK} 🪙`, 'gold');
    this.scene.hud.taskDone();
    Events.emit('task:complete', t);
    this.scene.checkpoint?.();
    if (t.endDialogue) await this.scene.say(t.endDialogue);
    this.applyGrant(t.grant);
    Save.write();
    this.busy = false;
    await this.next();
  }

  applyGrant(g) {
    if (!g) return;
    const s = Save.data;
    if (g.item) {
      s.inventory[g.item] = (s.inventory[g.item] || 0) + 1;
      toast(`You got: ${{ onion: '🧅 Onion', banana: '🍌 Banana', water: '🧃 Water' }[g.item] || g.item}!`, 'good');
    }
    if (g.hearts) { Economy.addHearts(g.hearts); toast(`+${g.hearts} ❤️ Kindness heart!`, 'good'); }
    if (g.power) {
      Powers.unlock(g.power);
      Audio.sfx('powerup');
      toast('🌱 EARTH POWER unlocked! Tap ✨', 'gold');
    }
  }

  update(dt) {
    const t = this.current;
    if (!t || this.busy) return;
    if (t.type === 'timer') {
      this.elapsed += dt;
      this.scene.hud.setTask(this.text());
      if (this.elapsed >= t.seconds * CONFIG.TIMER_SCALE) this.complete();
    } else if (t.type === 'reach') {
      const o = this.scene.world.find(t.target);
      if (o && Math.abs(this.scene.player.x - o.x) < (t.radius || 60) && Math.abs(this.scene.player.y - o.y) < 60) this.complete();
    }
  }

  text() {
    const t = this.current;
    if (!t) return '';
    if (t.type === 'timer') {
      const left = Math.max(0, Math.ceil(t.seconds * CONFIG.TIMER_SCALE - this.elapsed));
      return `${t.text} — ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    }
    if (t.type === 'collect') return `${t.text} (${this.progress}/${t.count})`;
    return t.text;
  }

  destroy() { this.unsub.forEach(u => u()); }
}
