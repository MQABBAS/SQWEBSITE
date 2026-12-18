import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { toast } from '../../ui/Toast.js';
import { el } from '../../ui/UIManager.js';
import { BLOCKS } from '../../systems/Blocks.js';
import { LevelScene } from '../story/LevelScene.js';
import { WORLD } from './BuildMap.js';
import { BuildWorld } from './BuildWorld.js';
import { SurvivalGame } from './SurvivalGame.js';
import { loadGrid } from './Survival.js';

// 🧱 My Build World: a BIG world (meadow, woods, hills and a mine, a lake, an old banana temple)
// where you can build ANYTHING with endless blocks. By day you explore and build; at night the silly
// 🍌 banana zombies shuffle out, so build a house, light lamps and keep your pets safe.
// It saves by itself, so your builds (and adventures) are still there next time.
export class BuildScene extends LevelScene {
  async enter() {
    this.worldClass = BuildWorld;
    this.data = { ...this.data, levelData: structuredClone(WORLD) };
    await super.enter();
    if (this.exited || !this.world) return;
    const g = this.world.blocks;
    let grew = false;
    if (Save.data.buildWorld) {
      const r = loadGrid(g, Save.data.buildWorld, Object.keys(BLOCKS));
      if (!r) toast('Your old build world did not fit, so here is a fresh one!');
      grew = r === 'grown';
    }
    this.saveT = 0;
    this.survival = new SurvivalGame(this);
    // eating a banana also gives back a heart
    const eat = this.needs.eat.bind(this.needs);
    this.needs.eat = n => { eat(n); this.survival?.ate(n); };
    this.builder.toggle(true);
    this.builder.creativeFar = false;
    Audio.music(this.survival.clock.night ? 'night' : 'builders');
    setTimeout(() => !this.exited && toast(grew ? '🌍 Your Build World grew BIGGER! Your builds are safe, and new lands wait to the right ➡' : '🧱 Endless blocks! Explore ➡, build a house 🏠 before night, and keep your pets safe from the banana zombies!', 'gold'), 600);
  }

  update(dt) {
    super.update(dt);
    if (!this.world?.blocks || !this.survival) return;
    this.survival.update(dt);
    this.saveT += dt;
    if (this.saveT > 3 && this.world.blocks.version !== this.savedV) this.saveNow();
  }

  // zombies and lost pets can't be built inside
  blockBodies() {
    const out = super.blockBodies();
    if (this.survival) {
      for (const z of this.survival.zombies) out.push({ x: z.x, y: z.y });
      for (const p of Object.values(this.survival.s.pets)) if (p.y != null) out.push({ x: p.x, y: p.y });
    }
    return out;
  }

  // F = 🍌 Banana Strike once you have a bat (otherwise the usual powers)
  openPowers() {
    if (this.builder?.bat()) return this.survival?.strike();
    return super.openPowers();
  }

  // ⏸ the pause menu gets a "Peaceful nights" switch
  extendPause(node) {
    const sv = this.survival;
    if (!sv) return;
    const b = el(`<button class="btn blue" data-peace>${sv.s.peaceful ? '😴 Peaceful nights: ON' : '🧟 Peaceful nights: OFF'}</button>`);
    b.onclick = e => { e.stopPropagation(); sv.setPeaceful(); b.textContent = sv.s.peaceful ? '😴 Peaceful nights: ON' : '🧟 Peaceful nights: OFF'; };
    const clear = node.querySelector('[data-a="clear"]');
    clear?.parentNode.insertBefore(b, clear);
  }

  saveNow() {
    this.saveT = 0;
    this.savedV = this.world.blocks.version;
    Save.data.buildWorld = this.world.blocks.serialize();
    Save.write();
  }

  clearWorld() {
    this.world.generate();
    Audio.sfx('crumble');
    toast('🧹 All clear! A fresh world to build on.');
    if (this.survival) { this.survival.s.bed = null; this.survival.refresh(true); }
    this.saveNow();
  }

  exit() {
    if (this.world?.blocks) this.saveNow();
    this.survival?.destroy();
    super.exit();
  }
}
