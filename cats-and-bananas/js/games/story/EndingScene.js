import { Scene } from '../../core/Scene.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell } from '../../core/Renderer.js';
import { drawCharacter } from '../../entities/Character.js';
import { drawPeel, drawHamster, drawTurtle, drawOwl, drawSeagull, drawBunny, drawPuppy, drawFishBowl, drawCrab, drawFox, drawPet } from '../../entities/Critters.js';
import { Particles } from '../../systems/ParticleSystem.js';
import { BUDDY } from './LevelScene.js';
import { drawGlim, drawWobbler, drawTwinkle, drawMoonBunny } from '../../entities/SpaceFolk.js';
import { drawAlien } from '../../entities/Alien.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { blockSprite } from '../../systems/Blocks.js';
import { drawMortar, drawPixel, drawRuby, drawGust, drawSandy, drawGrumblock, drawShard, drawCrumbler } from '../../entities/BlockFolk.js';

// The happy ending: the lab becomes Banana Haven, everyone waves, then the credits roll.
export class EndingScene extends Scene {
  async enter() {
    UI.hud(false);
    Audio.music('ending');
    const s = Save.data;
    if (!s.hero) { this.game.go('title'); return; }
    this.ch2 = this.data.chapter === 2;
    this.ch3 = this.data.chapter === 3;
    s.endingSeen = true;
    if (this.ch2) { s.chapter2Done = true; if (s.levelUnlocked < 9) s.levelUnlocked = 9; }
    if (this.ch3) { s.chapter3Done = true; if (s.levelUnlocked < 13) s.levelUnlocked = 13; }
    if (!this.ch2 && s.levelUnlocked < 6) s.levelUnlocked = 6;
    Save.write();
    this.particles = new Particles();
    this.buddy = BUDDY[s.hero.type] || BUDDY.cat;
    const credits = this.ch3 ? [
      ['🧱 Cats and Bananas 🧱', "Chapter 3: The Builder's Heart"],
      ['Starring', `${esc(s.hero.name)} the ${s.hero.type === 'chicken' ? 'Chicken Banana' : 'Cat'}`],
      ['The Order of the Trowel', 'Master Mortar · Pixel · Ruby · Captain Gust · Sandy'],
      ['And', 'Grumblock (the gentle giant!) · Grum Jr. · Pebble · Puff · the baby moles · the Crumblers'],
      ['Places rebuilt', '🌳 Cubehaven Meadow · 💎 Glimmer Caves · ☁️ Sky Islands · 🏜️ Sunstone Ruins · 🗿 The Fortress'],
      ['Shards found', `${(s.shards || []).length} / 4 💖`],
      ['Stars earned', `${Object.values(s.stars || {}).reduce((a, b) => a + b, 0)} / 39 ⭐`],
      ['The moral', 'Mistakes can be fixed. We rebuild together. 🧱💖'],
      ['Keep building!', 'Try 🧱 My Build World on the Chapter 3 map'],
    ] : this.ch2 ? [
      ['🚀 Cats and Bananas 🚀', 'Chapter 2: The Gloom Crown'],
      ['Starring', `${esc(s.hero.name)} the ${s.hero.type === 'chicken' ? 'Chicken Banana' : 'Cat'}`],
      ['Space buddies', 'Princess Glim · Nana Mochi · Mochi · Chief Wibble · Wobble · Jiggle · King Bloop'],
      ['And', 'Zorgax (nice again!) · Little Blip · Twinkle the star'],
      ['Places saved', '🌙 The Moon · 🪐 Planet Bloop · 👑 The Gloom Mothership'],
      ['Stars earned', `${Object.values(s.stars || {}).reduce((a, b) => a + b, 0)} / 24 ⭐`],
      ['The moral', 'Even grumpy people just need a friend. 💚'],
      ['Thank you for playing!', 'Look up at night: Twinkle is waving at you ⭐'],
    ] : [
      ['🍌 Cats and Bananas 🍌', ''],
      ['Starring', `${esc(s.hero.name)} the ${s.hero.type === 'chicken' ? 'Chicken Banana' : 'Cat'}`],
      ['Best buddy', this.buddy.name],
      ['With', 'Dr. Peel & Pip · Grandma Shell · Professor Hoot · Hootie · Gully · Pinchy · Kit · Clover · Bean · Bubbles · Mrs. Peapod · Zippy'],
      ['Powers', '🌱 Earth · 🌪️ Wind · 🌊 Water · 🌌 Space'],
      ['Lab notes found', `${s.notes.filter(n => n <= 5).length} / 5 📜`],
      ['Stars earned', `${Object.values(s.stars || {}).reduce((a, b) => a + b, 0)} / 15 ⭐`],
      ['The moral', 'Friends work better than bolts. 💛'],
      ['Thank you for playing!', 'Your house in Banana Haven is ready 🏠'],
    ];
    const node = el(`<div class="screen ending"><div class="ending-title">${this.ch3 ? '🧱 Cubehaven is rebuilt! 🧱' : this.ch2 ? '🪐 Planet Bloop is saved! 🪐' : '🌈 Banana Haven 🌈'}</div>
      <div class="credits"><div class="roll">${credits.map(([a, b]) => `<p><b>${a}</b>${b ? `<br>${b}` : ''}</p>`).join('')}</div></div>
      <div class="row end-btns hidden"><button class="btn green" data-a="house">🏠 My house</button><button class="btn" data-a="map">🗺️ Map</button>${this.ch3 ? '<button class="btn pink" data-a="build">🧱 My Build World</button>' : this.ch2 ? '<button class="btn pink" data-a="ch3">🧱 Chapter 3!</button>' : '<button class="btn pink" data-a="ch2">🚀 Chapter 2!</button>'}</div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      Audio.sfx('chime');
      if (a === 'ch2' || a === 'ch3') this.game.go('map', { chapter: +a[2] });
      else if (a === 'map') this.game.go('map', { chapter: this.ch3 ? 3 : this.ch2 ? 2 : 1 });
      else this.game.go(a);
    });
    this.node = node;
    UI.show(node);
    setTimeout(() => node.querySelector('.end-btns')?.classList.remove('hidden'), 6000);
  }

  update(dt) {
    super.update(dt);
    this.particles?.update(dt);
    if (this.particles && Math.random() < dt * 3) {
      const { w } = this.game.view;
      this.particles.confetti(Math.random() * w, -10, 6);
    }
  }

  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, G = h - 80;
    if (this.ch3) return this.drawBlocks(ctx, w, h, t, G);
    if (this.ch2) return this.drawSpace(ctx, w, h, t, G);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#FFB3C7'); g.addColorStop(0.55, '#FFE3A3'); g.addColorStop(1, '#FFF6E5');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // rainbow
    ['#FF6B8B', '#FFB36B', '#FFE066', '#7CE8A3', '#5BC0EB', '#B79CFF'].forEach((c, i) => {
      ctx.strokeStyle = c; ctx.globalAlpha = 0.55; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(w / 2, G + 40, Math.min(w * 0.42, 420) - i * 14, Math.PI, 0); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    // sun
    ctx.fillStyle = '#FFF3A6'; ell(ctx, w * 0.85, 90, 46, 46); ctx.fill();
    // banana trees
    for (let i = 0; i < 6; i++) {
      const x = (i + 0.5) * w / 6 + Math.sin(i * 3) * 30, sw = Math.sin(t + i) * 4;
      ctx.fillStyle = '#B07A4F'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 7, G); ctx.quadraticCurveTo(x + sw, G - 80, x + sw, G - 140); ctx.lineTo(x + 7 + sw, G - 140); ctx.quadraticCurveTo(x + 10 + sw, G - 80, x + 9, G); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5DBB63';
      for (let k = 0; k < 5; k++) { ctx.save(); ctx.translate(x + 3 + sw, G - 140); ctx.rotate(-Math.PI / 2 + (k - 2) * 0.6 + Math.sin(t * 1.5 + k) * 0.05); ell(ctx, 30, 0, 32, 10); ctx.fill(); ctx.stroke(); ctx.restore(); }
      ctx.fillStyle = '#FFE066';
      for (let k = 0; k < 3; k++) { ell(ctx, x + sw - 4 + k * 6, G - 124 + k * 3, 4, 9); ctx.fill(); ctx.stroke(); }
    }
    // grass
    ctx.fillStyle = '#9EDB95'; ctx.fillRect(0, G, w, h - G);
    ctx.fillStyle = '#7FD17A'; ctx.fillRect(0, G, w, 8);
    for (let x = 10; x < w; x += 46) { ctx.fillStyle = ['#FF8FB1', '#FFE066', '#B79CFF'][(x / 46 | 0) % 3]; ell(ctx, x, G + 24 + (x % 3) * 10, 5, 5); ctx.fill(); }

    // everyone waving
    const s = Save.data, cx = w / 2, sc = Math.min(1, w / 1100), bob = k => Math.abs(Math.sin(t * 3 + k)) * 6;
    const row = [
      k => drawTurtle(ctx, 0, 0, t, { grandma: true, scale: 1 }),
      k => drawOwl(ctx, 0, -bob(k), t, { professor: true, flap: true }),
      k => drawSeagull(ctx, 0, -bob(k), t, { bandana: true }),
      k => drawFox(ctx, 0, -bob(k), t, { anim: 'walk' }),
      k => drawBunny(ctx, 0, -bob(k), t, { happy: true }),
      k => drawPeel(ctx, 0, 0, t, { happy: true }),
      k => drawHamster(ctx, 0, -bob(k) * 2, t, { happy: true }),
      k => drawPuppy(ctx, 0, -bob(k), t, { happy: true, anim: 'walk' }),
      k => drawCrab(ctx, 0, -bob(k), t, { anim: 'walk' }),
      k => drawFishBowl(ctx, 0, 0, t, {}),
    ];
    ctx.save(); ctx.translate(cx, G); ctx.scale(sc, sc);
    const span = 1000;
    row.forEach((f, k) => {
      const x = -span / 2 + (k + 0.5) * span / row.length;
      if (Math.abs(x) < 120) return;
      ctx.save(); ctx.translate(x, 0); f(k); ctx.restore();
    });
    drawCharacter(ctx, s.hero, { x: -40, y: -Math.abs(Math.sin(t * 4)) * 14, scale: 1.1, t, anim: 'jump', facing: 1, cos: s.cosmetics.equipped });
    drawCharacter(ctx, this.buddy.hero, { x: 40, y: -Math.abs(Math.sin(t * 4 + 1)) * 14, scale: 1.1, t, anim: 'jump', facing: -1, cos: this.buddy.cos });
    if (s.pets.active) drawPet(ctx, s.pets.active, 0, -150 + Math.sin(t * 2) * 6, t, { facing: 1, anim: 'walk', flying: true });
    ctx.restore();
    this.particles?.draw(ctx);
  }

  drawBlocks(ctx, w, h, t, G) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#8FD3FF'); g.addColorStop(0.6, '#FFD3E8'); g.addColorStop(1, '#FFF6E5');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(w * 0.85, 90); ctx.rotate(t * 0.1); ctx.fillStyle = '#FFE680'; ctx.fillRect(-30, -30, 60, 60); ctx.restore();
    drawShard(ctx, w * 0.5, h * 0.22, t, { scale: 2 });
    const T = 40;
    // little block houses along the back
    for (let i = 0; i < 5; i++) {
      const x = (i + 0.5) * w / 5 - 60, wall = ['planks', 'brick', 'sandstone', 'cobble', 'woolPink'][i];
      for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) ctx.drawImage(blockSprite(r === 0 && c === 1 ? 'door' : r === 1 && c === 2 ? 'window' : wall), x + c * T, G - (r + 1) * T - 70, T, T);
      for (let c = -1; c < 4; c++) ctx.drawImage(blockSprite('roof'), x + c * T, G - 3 * T - 70, T, T);
    }
    for (let x = 0; x < w; x += T) { ctx.drawImage(blockSprite('grass'), x, G, T, T); ctx.drawImage(blockSprite('dirt'), x, G + T, T, T); }
    const s = Save.data, cx = w / 2, sc = Math.min(1, w / 1100), bob = k => Math.abs(Math.sin(t * 3 + k)) * 8;
    const row = [
      k => drawGrumblock(ctx, 0, 0, t, { scale: 0.42, mood: 'happy', facing: 1 }),
      k => drawMortar(ctx, 0, -bob(k), t, { happy: true }),
      k => drawPixel(ctx, 0, -bob(k), t, { happy: true }),
      k => drawCrumbler(ctx, 0, -bob(k), t, { facing: 1 }),
      k => drawRuby(ctx, 0, -bob(k), t, { happy: true, facing: -1 }),
      k => drawGust(ctx, 0, -bob(k), t, { happy: true, facing: -1 }),
      k => drawSandy(ctx, 0, -bob(k), t, { happy: true, facing: -1, scale: 0.8 }),
    ];
    ctx.save(); ctx.translate(cx, G); ctx.scale(sc, sc);
    const span = 1000;
    row.forEach((f, k) => {
      const x = -span / 2 + (k + 0.5) * span / row.length;
      if (Math.abs(x) < 120) return;
      ctx.save(); ctx.translate(x, 0); f(k); ctx.restore();
    });
    drawCharacter(ctx, s.hero, { x: -40, y: -Math.abs(Math.sin(t * 4)) * 14, scale: 1.1, t, anim: 'jump', facing: 1, cos: s.cosmetics.equipped });
    drawCharacter(ctx, this.buddy.hero, { x: 40, y: -Math.abs(Math.sin(t * 4 + 1)) * 14, scale: 1.1, t, anim: 'jump', facing: -1, cos: this.buddy.cos });
    ctx.restore();
    this.particles?.draw(ctx);
  }

  drawSpace(ctx, w, h, t, G) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2B1F5C'); g.addColorStop(0.6, '#B05BD6'); g.addColorStop(1, '#FFB3C7');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { ctx.globalAlpha = 0.4 + Math.sin(t * 2 + i) * 0.3; ctx.fillStyle = '#fff'; ell(ctx, (i * 137) % w, (i * 71) % (h * 0.5), 1.5, 1.5); ctx.fill(); }
    ctx.globalAlpha = 1;
    drawTwinkle(ctx, w * 0.82, 90, t, { scale: 1.6 });
    ['#FF6B8B', '#FFB36B', '#FFE066', '#7CE8A3', '#5BC0EB', '#B79CFF'].forEach((c, i) => {
      ctx.strokeStyle = c; ctx.globalAlpha = 0.55; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(w / 2, G + 40, Math.min(w * 0.42, 420) - i * 14, Math.PI, 0); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    // jelly-trees
    for (let i = 0; i < 6; i++) {
      const x = (i + 0.5) * w / 6, c = ['#FF6B8B', '#FFE066', '#7CE8A3', '#5BC0EB', '#B79CFF', '#FFB36B'][i];
      ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.fillStyle = '#C38BE8';
      ctx.fillRect(x - 6, G - 110, 12, 110); ctx.strokeRect(x - 6, G - 110, 12, 110);
      ctx.fillStyle = c; ell(ctx, x, G - 120 + Math.sin(t * 2 + i) * 4, 40, 30); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#C36BE8'; ctx.fillRect(0, G, w, h - G);
    ctx.fillStyle = '#E08BF0'; ctx.fillRect(0, G, w, 8);
    const s = Save.data, cx = w / 2, sc = Math.min(1, w / 1100), bob = k => Math.abs(Math.sin(t * 3 + k)) * 8;
    const row = [
      k => drawWobbler(ctx, 0, -bob(k), t, { color: '#7CE8A3', king: true, happy: true }),
      k => drawWobbler(ctx, 0, -bob(k), t, { color: '#FF6B8B', happy: true }),
      k => drawMoonBunny(ctx, 0, -bob(k), t, { grandma: true, happy: true }),
      k => drawGlim(ctx, 0, -bob(k), t, { happy: true, scale: 1.2 }),
      k => { ctx.scale(0.5, 0.5); drawAlien(ctx, 0, 0, t, { nice: true, facing: -1 }); },
      k => drawWobbler(ctx, 0, -bob(k), t, { color: '#5BC0EB', happy: true }),
      k => drawMoonBunny(ctx, 0, -bob(k), t, { happy: true }),
      k => drawWobbler(ctx, 0, -bob(k), t, { color: '#FFE066', happy: true }),
      k => drawPet(ctx, 'blip', 0, -60 - bob(k), t, { flying: true, love: 1 }),
    ];
    ctx.save(); ctx.translate(cx, G); ctx.scale(sc, sc);
    const span = 1000;
    row.forEach((f, k) => {
      const x = -span / 2 + (k + 0.5) * span / row.length;
      if (Math.abs(x) < 120) return;
      ctx.save(); ctx.translate(x, 0); f(k); ctx.restore();
    });
    drawCharacter(ctx, s.hero, { x: -40, y: -Math.abs(Math.sin(t * 4)) * 14, scale: 1.1, t, anim: 'jump', facing: 1, cos: s.cosmetics.equipped });
    drawCharacter(ctx, this.buddy.hero, { x: 40, y: -Math.abs(Math.sin(t * 4 + 1)) * 14, scale: 1.1, t, anim: 'jump', facing: -1, cos: this.buddy.cos });
    ctx.restore();
    this.particles?.draw(ctx);
  }
}
