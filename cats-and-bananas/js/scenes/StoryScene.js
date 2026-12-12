import { Scene } from '../core/Scene.js';
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { OUTLINE as OUT, ell, star, rng } from '../core/Renderer.js';
import { drawCharacter } from '../entities/Character.js';
import { drawPeel, drawHamster, drawPet } from '../entities/Critters.js';
import { drawAlien } from '../entities/Alien.js';
import { drawGlim, drawRocket, drawGloomCrown, drawWobbler, drawTwinkle, drawMoonBunny } from '../entities/SpaceFolk.js';
import { drawUnicorn } from '../entities/Unicorn.js';
import { UNICORNS, Unicorns } from '../systems/Unicorns.js';
import { Particles } from '../systems/ParticleSystem.js';
import { BUDDY } from './LevelScene.js';
import { UI, el } from '../ui/UIManager.js';

const RAINBOW = ['#FF6B8B', '#FFB347', '#FFE066', '#7CE8A3', '#5BC0EB', '#B79CFF'];
const r0 = rng(12);
const STARS = Array.from({ length: 120 }, () => ({ x: r0(), y: r0(), s: 0.5 + r0() * 1.6, p: r0() * 6 }));

// ---------- backgrounds ----------
function space(ctx, w, h, t) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#05051A'); g.addColorStop(1, '#2B1F5C');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  for (const s of STARS) { ctx.globalAlpha = 0.5 + Math.sin(t * 2 + s.p) * 0.4; ctx.fillStyle = '#fff'; ell(ctx, s.x * w, s.y * h, s.s, s.s); ctx.fill(); }
  ctx.globalAlpha = 1;
}
function night(ctx, w, h, t, G) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1B1850'); g.addColorStop(1, '#6B5BA8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  for (const s of STARS) { if (s.y > 0.6) continue; ctx.globalAlpha = 0.5 + Math.sin(t * 2 + s.p) * 0.4; ctx.fillStyle = '#fff'; ell(ctx, s.x * w, s.y * h, s.s, s.s); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#5DA45F'; ctx.fillRect(0, G, w, h - G); ctx.fillStyle = '#7FD17A'; ctx.fillRect(0, G, w, 6);
}
function planet(ctx, x, y, r, col, grey = 0) {
  ctx.fillStyle = grey ? '#9A97A8' : col; ell(ctx, x, y, r, r); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
  if (!grey) { ctx.fillStyle = 'rgba(255,255,255,.3)'; ell(ctx, x - r * 0.3, y - r * 0.35, r * 0.35, r * 0.18); ctx.fill(); RAINBOW.forEach((c, i) => { ctx.fillStyle = c; ell(ctx, x - r * 0.5 + i * r * 0.2, y + r * 0.3, r * 0.08, r * 0.08); ctx.fill(); }); }
}
function hero(ctx, x, y, t, o = {}) { const s = Save.data; drawCharacter(ctx, s.hero, { x, y, t, anim: 'idle', facing: 1, cos: s.cosmetics.equipped, scale: 1.2, ...o }); }
function buddy(ctx, x, y, t, o = {}) { const b = BUDDY[Save.data.hero?.type === 'chicken' ? 'chicken' : 'cat']; drawCharacter(ctx, b.hero, { x, y, t: t + 1, anim: 'idle', facing: -1, cos: b.cos, scale: 1.2, ...o }); }
function firstUnicorn() { return UNICORNS[Unicorns.friends[0]] || UNICORNS.sparkle; }

// ---------- the stories ----------
// Each page: art(ctx, w, h, t) and a line of text (who says it, if anyone).
export const STORIES = {
  intro: {
    title: 'Chapter 2: The Gloom Crown', music: 'space', next: { scene: 'level', data: { level: 6 } },
    pages: [
      { text: 'One warm night in Banana Haven, everybody was having the biggest party ever. 🎉', art(ctx, w, h, t) { const G = h * 0.78; night(ctx, w, h, t, G); hero(ctx, w * 0.42, G, t, { anim: 'jump', y: G - Math.abs(Math.sin(t * 4)) * 14 }); buddy(ctx, w * 0.58, G, t, { anim: 'jump', y: G - Math.abs(Math.sin(t * 4 + 1)) * 14 }); drawPeel(ctx, w * 0.25, G, t, { happy: true, scale: 1.2 }); drawHamster(ctx, w * 0.75, G - Math.abs(Math.sin(t * 5)) * 10, t, { happy: true, scale: 1.4 }); } },
      { text: 'Then… WHOOOSH! A shooting star zoomed across the sky… and CRASHED in the garden! 💫', art(ctx, w, h, t) { const G = h * 0.78; night(ctx, w, h, t, G); const k = (t % 2.2) / 2.2; const x = w * (0.1 + k * 0.6), y = h * (0.1 + k * 0.62); for (let i = 0; i < 8; i++) { ctx.fillStyle = `rgba(255,243,166,${0.5 - i * 0.06})`; ell(ctx, x - i * 18, y - i * 14, 10 - i, 10 - i); ctx.fill(); } star(ctx, x, y, 18, '#FFE066', OUT, 5, 0.45); hero(ctx, w * 0.82, G, t, { facing: -1 }); } },
      { who: 'glim', text: '"Hello! I\'m Princess Glim from Planet Bloop. PLEASE help us!" said a tiny pink alien.', art(ctx, w, h, t) { const G = h * 0.78; night(ctx, w, h, t, G); ctx.fillStyle = '#8F8BAD'; ell(ctx, w * 0.5, G + 4, 70, 16); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke(); drawGlim(ctx, w * 0.5, G, t, { scale: 2.2, happy: true }); hero(ctx, w * 0.25, G, t); buddy(ctx, w * 0.75, G, t); } },
      { who: 'glim', text: '"A grumpy GLOOM CROWN fell from space. It is stealing all the colours, music and giggles from my planet!"', art(ctx, w, h, t) { space(ctx, w, h, t); planet(ctx, w * 0.35, h * 0.55, Math.min(w, h) * 0.25, '#FF8FC8', (t % 3) > 1.5); drawGloomCrown(ctx, w * 0.7, h * 0.5, t, { scale: 2.2 }); } },
      { who: 'glim', text: '"It sat on Zorgax\'s head and made him mean. That\'s why he came to Earth! It wasn\'t really his fault…"', art(ctx, w, h, t) { space(ctx, w, h, t); drawAlien(ctx, w * 0.5, h * 0.95, t, { scale: 1.2, facing: 1, gloom: true }); drawGloomCrown(ctx, w * 0.5, h * 0.95 - 340, t, { scale: 1.3 }); } },
      { who: 'peelr', text: 'Dr. Peel pulled off a giant sheet. "TA-DA! The BANANA ROCKET! It only needs a little Star Fuel from the Moon…"', art(ctx, w, h, t) { const G = h * 0.82; night(ctx, w, h, t, G); drawRocket(ctx, w * 0.55, G, t, { scale: 1.6 }); drawPeel(ctx, w * 0.25, G, t, { happy: true, scale: 1.4 }); drawGlim(ctx, w * 0.8, G, t, { scale: 1.4, happy: true }); } },
      { text: '3… 2… 1… BLAST OFF! 🚀 Next stop: THE MOON!', art(ctx, w, h, t) { space(ctx, w, h, t); const y = h * 0.9 - ((t * 120) % (h * 1.4)); drawRocket(ctx, w * 0.5, y + h * 0.4, t, { scale: 1.2, flame: 1, rider: { hero: Save.data.hero, cos: Save.data.cosmetics.equipped } }); ell(ctx, w * 0.82, h * 0.25, 46, 46); ctx.fillStyle = '#D8D5EA'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke(); } },
    ],
  },
  bloop: {
    title: 'Planet Bloop', music: 'space', next: { scene: 'map', data: { chapter: 2 } },
    pages: [
      { text: 'The Banana Rocket zoomed past comets and space-rocks until… there it was. Planet Bloop. 🪐', art(ctx, w, h, t) { space(ctx, w, h, t); planet(ctx, w * 0.6, h * 0.55, Math.min(w, h) * 0.32, '#FF8FC8', 1); drawRocket(ctx, w * 0.2 + Math.sin(t) * 10, h * 0.5, t, { scale: 0.5, flame: 0.8, tilt: 1.2 }); } },
      { who: 'glim', text: '"Oh no… it\'s all GREY. It used to be every colour of the jelly-bean jar." 😢', art(ctx, w, h, t) { space(ctx, w, h, t); drawGlim(ctx, w * 0.5, h * 0.85, t, { scale: 2.6, sad: true }); } },
      { who: 'hero', text: '"Don\'t worry, Glim. We\'ll bring every single colour back. That\'s a promise!" 💪', art(ctx, w, h, t) { space(ctx, w, h, t); hero(ctx, w * 0.4, h * 0.85, t, { scale: 1.8, anim: 'cast' }); drawGlim(ctx, w * 0.62, h * 0.85, t, { scale: 1.8, happy: true }); } },
    ],
  },
  ship: {
    title: 'The Gloom Mothership', music: 'gloom', next: { scene: 'map', data: { chapter: 2 } },
    pages: [
      { text: 'High above Planet Bloop floated a gigantic spaceship shaped like a spiky crown: the GLOOM MOTHERSHIP.', art(ctx, w, h, t) { space(ctx, w, h, t); planet(ctx, w * 0.5, h * 1.2, w * 0.5, '#FF8FC8', 0); ctx.save(); ctx.translate(w * 0.5, h * 0.35 + Math.sin(t) * 6); ctx.scale(1.4, 1.4); drawGloomCrown(ctx, 0, 40, t, { scale: 2.4 }); ctx.restore(); } },
      { who: 'zorg', text: 'From inside, a small sad voice called: "Help… me…" It was ZORGAX.', art(ctx, w, h, t) { space(ctx, w, h, t); ctx.globalAlpha = 0.6 + Math.sin(t * 2) * 0.2; drawAlien(ctx, w * 0.5, h * 0.95, t, { scale: 1.1, gloom: true }); ctx.globalAlpha = 1; } },
      { who: 'unicorn', text: '"Hop on!" A rainbow bridge shimmered up into the sky. The final adventure was beginning! 🌈', art(ctx, w, h, t) { space(ctx, w, h, t); RAINBOW.forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(w * 0.5, h * 1.1, Math.min(w, h) * 0.75 - i * 16, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); }); drawUnicorn(ctx, w * 0.3 + ((t * 60) % (w * 0.4)), h * 0.5, t, firstUnicorn(), { anim: 'run', scale: 1.1 }); } },
    ],
  },
  finale: {
    title: 'The Colours Come Home', music: 'friends', next: { scene: 'ending', data: { chapter: 2 } },
    pages: [
      { text: 'WHOOOSH! Every stolen colour flew out of the Mothership and splashed back onto Planet Bloop! 🌈', art(ctx, w, h, t) { space(ctx, w, h, t); planet(ctx, w * 0.5, h * 0.62, Math.min(w, h) * 0.3, '#FF8FC8', 0); for (let i = 0; i < 12; i++) { const a = t * 1.5 + i; ctx.fillStyle = RAINBOW[i % 6]; ell(ctx, w * 0.5 + Math.cos(a) * (120 + (i * 13) % 60), h * 0.62 + Math.sin(a) * (90 + (i * 7) % 40), 10, 10); ctx.fill(); } } },
      { who: 'zorg', text: '"I\'m so sorry I scared you, and took your pet. Can you forgive me?" asked Zorgax. "Of course!" you said. 💚', art(ctx, w, h, t) { const G = h * 0.85; space(ctx, w, h, t); drawAlien(ctx, w * 0.62, G, t, { scale: 0.9, nice: true, facing: -1 }); hero(ctx, w * 0.32, G, t, { scale: 1.6 }); } },
      { text: 'And guess what? Little Blip was Zorgax\'s nephew all along! What a happy hug. 👾💚👽', art(ctx, w, h, t) { const G = h * 0.85; space(ctx, w, h, t); drawAlien(ctx, w * 0.5, G, t, { scale: 0.9, nice: true, facing: 1, mouthOpen: 1 }); drawPet(ctx, 'blip', w * 0.5 + 70, G - 220 + Math.sin(t * 3) * 8, t, { flying: true, love: 1 }); } },
      { who: 'twinkle', text: 'Twinkle the star wasn\'t lonely any more. Now she shines for EVERYONE, every single night. ⭐', art(ctx, w, h, t) { space(ctx, w, h, t); drawTwinkle(ctx, w * 0.5, h * 0.6, t, { scale: 4 }); } },
      { text: 'There was a HUGE jelly party on Planet Bloop. The Wobblers wobbled, the unicorns danced, and everyone sang. 🎶', art(ctx, w, h, t) { const G = h * 0.82; const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7B4BD6'); g.addColorStop(1, '#FFD3A8'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#C36BE8'; ctx.fillRect(0, G, w, h - G); [['#FF6B8B', 0.08], ['#FFE066', 0.22], ['#7CE8A3', 0.78], ['#5BC0EB', 0.92]].forEach(([c, k], i) => drawWobbler(ctx, w * k, G - Math.abs(Math.sin(t * 3 + i)) * 10, t + i, { color: c, scale: 1.5, happy: true, king: i === 2 })); hero(ctx, w * 0.38, G, t, { anim: 'jump', y: G - Math.abs(Math.sin(t * 4)) * 16 }); drawMoonBunny(ctx, w * 0.5, G - Math.abs(Math.sin(t * 5)) * 20, t, { scale: 1.4, happy: true }); drawGlim(ctx, w * 0.62, G, t, { scale: 1.5, happy: true }); } },
      { text: 'Then the Banana Rocket flew everyone home to Banana Haven, under a sky full of friendly stars. THE END… for now! 🍌🚀', art(ctx, w, h, t) { space(ctx, w, h, t); planet(ctx, w * 0.8, h * 0.75, Math.min(w, h) * 0.18, '#4FA8E8', 0); drawRocket(ctx, w * 0.35 + Math.sin(t) * 12, h * 0.55, t, { scale: 0.7, flame: 0.8, tilt: 1.3, rider: { hero: Save.data.hero, cos: Save.data.cosmetics.equipped } }); } },
    ],
  },
};

// 📖 A storybook between levels: tap to turn the page.
export class StoryScene extends Scene {
  async enter() {
    UI.hud(false);
    this.story = STORIES[this.data.id] || STORIES.intro;
    this.i = 0; this.pageT = 0;
    this.particles = new Particles();
    Audio.music(this.story.music || 'space');
    Save.data.story = Save.data.story || {};
    const node = el(`<div class="screen story"><div class="story-title"></div>
      <div class="story-box"><span class="who"></span><p class="txt"></p><div class="row"><span class="pg muted"></span><button class="btn small ghost" data-a="skip">Skip ⏭</button><button class="btn green" data-a="next">Next ▶</button></div></div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'skip') { Audio.sfx('boop'); this.finish(); return; }
      this.next();
    });
    this.node = node;
    UI.show(node);
    this.render();
  }

  render() {
    const p = this.story.pages[this.i], n = this.node;
    n.querySelector('.story-title').textContent = `📖 ${this.story.title}`;
    const who = { glim: '👽 Princess Glim', zorg: '👽 Zorgax', twinkle: '⭐ Twinkle', peelr: '🧑‍🔬 Dr. Peel', hero: `${Save.data.hero?.type === 'chicken' ? '🐔' : '🐱'} ${Save.data.hero?.name || ''}`, unicorn: `🦄 ${firstUnicorn().name}` }[p.who] || '';
    n.querySelector('.who').textContent = who;
    n.querySelector('.who').classList.toggle('hidden', !who);
    n.querySelector('.txt').textContent = p.text;
    n.querySelector('.pg').textContent = `${this.i + 1} / ${this.story.pages.length}`;
    n.querySelector('[data-a="next"]').textContent = this.i === this.story.pages.length - 1 ? "Let's go! 🚀" : 'Next ▶';
    const box = n.querySelector('.story-box'); box.classList.remove('turn'); void box.offsetWidth; box.classList.add('turn');
    this.pageT = 0;
    Audio.sfx('pop');
  }

  next() {
    if (this.pageT < 0.35) return;     // no accidental double-taps
    this.i++;
    if (this.i >= this.story.pages.length) return this.finish();
    this.render();
  }

  finish() {
    if (this.done) return;
    this.done = true;
    Save.data.story[this.data.id || 'intro'] = true;
    Save.write();
    const nx = this.story.next;
    this.game.go(nx.scene, nx.data);
  }

  update(dt) {
    super.update(dt);
    this.pageT += dt;
    this.particles.update(dt);
    if (Math.random() < dt * 2) this.particles.add({ type: 'sparkle', x: Math.random() * this.game.view.w, y: Math.random() * this.game.view.h * 0.6, life: 1, size: 4, color: RAINBOW[Math.floor(Math.random() * 6)] });
  }

  draw(ctx) {
    const { w, h } = this.game.view;
    const p = this.story?.pages[this.i];
    if (!p) { ctx.fillStyle = '#05051A'; ctx.fillRect(0, 0, w, h); return; }
    // the picture fills the top part; the text box sits at the bottom
    const ph = h * 0.74;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, ph); ctx.clip();
    p.art(ctx, w, ph, this.t);
    ctx.restore();
    ctx.fillStyle = '#FFF6E5'; ctx.fillRect(0, ph, w, h - ph);
    ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, ph); ctx.lineTo(w, ph); ctx.stroke();
    this.particles.draw(ctx);
    if (this.pageT < 0.4) { ctx.fillStyle = `rgba(255,246,229,${1 - this.pageT / 0.4})`; ctx.fillRect(0, 0, w, ph); }
  }
}
