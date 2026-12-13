import { Audio } from '../../../core/Audio.js';
import { CapsuleEscape } from './CapsuleEscape.js';
import { drawBunny, drawPuppy, drawFishBowl } from '../../../entities/Critters.js';
import { Pets } from '../../../systems/PetSystem.js';
import { toast } from '../../../ui/Toast.js';

// Level 5: three friends are stuck in capsules, just like you were.
// Walk up to a capsule to open it (6 bolts each, while Dr. Peel naps).
const FRIENDS = {
  bunny: { draw: (ctx, x, y, t, o) => drawBunny(ctx, x, y, t, { scale: 1.6, facing: o.facing }), line: 'Clover the bunny is free! "Thank you, thank you!" 🐰', sound: 'pop' },
  bean: { draw: (ctx, x, y, t, o) => drawPuppy(ctx, x, y, t, { scale: 1.7, facing: o.facing, happy: !o.sleeping }), line: 'Bean the puppy is free… and wants to come with YOU! 🐶', sound: 'bark' },
  fish: { draw: (ctx, x, y, t) => drawFishBowl(ctx, x, y, t, { scale: 1.6 }), line: 'Bubbles the goldfish is free! *happy blub* 🐠', sound: 'drip' },
};

export class Rescue {
  constructor(scene, task) {
    this.scene = scene;
    this.caps = scene.world.objects.filter(o => o.type === 'capsule');
    this.freed = this.caps.filter(c => c.freed).length;
    this.inner = null;
    this.busy = false;
  }

  get fullscreen() { return !!this.inner; }
  get hud() { return false; }

  update(dt) {
    if (this.inner) { this.inner.update(dt); return; }
    const p = this.scene.player;
    for (const c of this.caps) {
      if (c.freed || this.busy) continue;
      if (Math.abs(p.x - c.x) < 55 && p.onGround) this.open(c);
    }
  }

  open(c) {
    this.busy = true;
    const F = FRIENDS[c.friend];
    this.scene.fadeTo(() => {
      this.inner = new CapsuleEscape(this.scene, null, {
        bolts: 6, drawInside: F.draw, sound: F.sound,
        wakeText: '…someone is trapped in here!', swipeText: '👆 Swipe to help your friend jump out!',
        onDone: () => this.freedOne(c),
      });
    });
  }

  freedOne(c) {
    this.scene.fadeTo(() => {
      this.inner = null;
      this.busy = false;
      c.freed = true;
      this.freed++;
      const npc = this.scene.world.find(c.friend);
      if (npc && c.friend !== 'bean') { npc.hiddenNow = false; npc.happy = 3; }
      this.scene.teleport(c.x + 70);
      Audio.sfx('fanfare');
      toast(FRIENDS[c.friend].line, 'gold');
      if (c.friend === 'bean') Pets.give('puppy');
      this.scene.world.caughtCool = 2.5;
      this.scene.hud.setTask(`${this.scene.tasks.current.text} (${this.freed}/${this.caps.length})`, { pop: true });
      if (this.freed >= this.caps.length) setTimeout(() => !this.scene.exited && this.scene.endMini(), 600);
    });
  }

  target() {
    const p = this.scene.player;
    const left = this.caps.filter(c => !c.freed).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
    return left[0] || null;
  }

  draw(ctx) { this.inner?.draw(ctx); }
}
