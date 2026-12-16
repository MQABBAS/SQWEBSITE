// 🖥️ A Host owns the world and runs everyone's commands at a steady 20 ticks a second.
// LocalHost: solo and couch play, in this tab. PeerHost (a friend's device, Game Center) and
// ServerHost (our own servers) will offer exactly the same send / update / on interface.
import { TICK } from './World.js';
import { runCommand } from './Commands.js';

export class LocalHost {
  constructor(world) {
    this.world = world;
    this.queue = [];
    this.acc = 0;
    this.listeners = [];
    this.log = [];            // every command with its tick (replays, and later safety reports)
    this.rejected = 0;
  }
  send(cmd) { this.queue.push(cmd); }
  on(fn) { this.listeners.push(fn); return () => { this.listeners = this.listeners.filter(f => f !== fn); }; }

  // run the commands waiting, then as many ticks as real time asks for (at most 5 per frame)
  update(dt) {
    this.acc = Math.min(this.acc + dt, TICK * 5);
    while (this.acc >= TICK) { this.acc -= TICK; this.tick(); }
  }
  tick() {
    for (const c of this.queue) {
      if (runCommand(this.world, c)) this.log.push({ t: this.world.tick, ...c });
      else this.rejected++;
    }
    this.queue.length = 0;
    this.world.step();
    for (const ev of this.world.drain()) for (const fn of this.listeners) fn(ev);
  }
  // how far between ticks we are (for smooth drawing)
  get alpha() { return this.acc / TICK; }
}
