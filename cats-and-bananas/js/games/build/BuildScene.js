import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { toast } from '../../ui/Toast.js';
import { LevelScene } from '../story/LevelScene.js';

// 🧱 My Build World: a big sunny meadow where you can build ANYTHING with endless blocks.
// It saves by itself, so your builds are still there next time.
const WORLD = {
  id: 0, name: 'My Build World', world: 'block', theme: 'meadow', music: 'builders', sandbox: true,
  worldWidth: 3600, playerStart: 260, jumpHeight: 60, companion: true,
  startNeeds: { hunger: 100, thirst: 100 },
  terrain: [{ from: 60, to: 76, h: 1, top: 'grass', fill: 'dirt' }, { from: 64, to: 72, h: 2, top: 'grass', fill: 'dirt' }],
  trees: [{ col: 3, h: 3 }, { col: 30, h: 4 }, { col: 82, h: 3 }],
  objects: [
    { type: 'sign', x: 120, text: 'My Build World\nBuild anything! 🧱' },
    { type: 'workbench', x: 420 },
    { type: 'well', x: 560, drink: true },
    { type: 'sheep', x: 1500, wool: 'woolPink' }, { type: 'sheep', x: 1700, wool: 'woolBlue' },
  ],
  tasks: [{ id: 'free', type: 'free', text: '🧱 My Build World: build anything you like!' }],
};

export class BuildScene extends LevelScene {
  async enter() {
    this.data = { ...this.data, levelData: structuredClone(WORLD) };
    await super.enter();
    if (this.exited || !this.world) return;
    const g = this.world.blocks;
    if (Save.data.buildWorld && !g.load(Save.data.buildWorld)) toast('Your old build world did not fit, so here is a fresh one!');
    this.saveT = 0;
    this.builder.toggle(true);
    this.builder.creativeFar = false;
    Audio.music('builders');
    setTimeout(() => !this.exited && toast('🧱 Endless blocks! Pick one from the drawer on the right, then tap to build. Your world saves by itself.', 'gold'), 600);
  }

  update(dt) {
    super.update(dt);
    if (!this.world?.blocks) return;
    this.saveT += dt;
    if (this.saveT > 3 && this.world.blocks.version !== this.savedV) this.saveNow();
  }

  saveNow() {
    this.saveT = 0;
    this.savedV = this.world.blocks.version;
    Save.data.buildWorld = this.world.blocks.serialize();
    Save.write();
  }

  clearWorld() {
    const g = this.world.blocks;
    g.cells.fill(null); g.version++;
    for (const T of WORLD.terrain) for (let c = T.from; c < T.to; c++) for (let r = 0; r < T.h; r++) g.set(c, r, r === T.h - 1 ? T.top : T.fill);
    for (const tr of WORLD.trees) this.world.plantTree(tr.col, tr.h);
    Audio.sfx('crumble');
    toast('🧹 All clear! A fresh meadow to build on.');
    this.saveNow();
  }

  exit() {
    if (this.world?.blocks) this.saveNow();
    super.exit();
  }
}
