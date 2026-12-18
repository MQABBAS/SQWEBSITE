import { Scene } from '../../core/Scene.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, star, rng } from '../../core/Renderer.js';
import { drawCharacter, heroIcon } from '../../entities/Character.js';
import { drawPeel, drawHamster, drawPet } from '../../entities/Critters.js';
import { drawAlien } from '../../entities/Alien.js';
import { drawGlim, drawRocket, drawGloomCrown, drawWobbler, drawTwinkle, drawMoonBunny } from '../../entities/SpaceFolk.js';
import { drawUnicorn } from '../../entities/Unicorn.js';
import { UNICORNS, Unicorns } from '../../systems/Unicorns.js';
import { Particles } from '../../systems/ParticleSystem.js';
import { BUDDY, heroPaw } from './LevelScene.js';
import { UI, el } from '../../ui/UIManager.js';
import { blockSprite } from '../../systems/Blocks.js';
import { drawMortar, drawPixel, drawRuby, drawGust, drawSandy, drawCrumbler, drawGrumblock, drawShard, drawPuffsheep, drawBalloon, drawPebble } from '../../entities/BlockFolk.js';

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
function hero(ctx, x, y, t, o = {}) { const s = Save.data; drawCharacter(ctx, s.hero || { type: 'cat', pattern: 'tabby', colors: { main: '#F4A340', second: '#FFF3DC', third: '#C46A1E' } }, { x, y, t, anim: 'idle', facing: 1, cos: s.cosmetics?.equipped, scale: 1.2, ...o }); }
function buddy(ctx, x, y, t, o = {}) { const b = BUDDY[Save.data.hero?.type === 'chicken' ? 'chicken' : 'cat']; drawCharacter(ctx, b.hero, { x, y, t: t + 1, anim: 'idle', facing: -1, cos: b.cos, scale: 1.2, ...o }); }
// 🧱 blocky backgrounds for Chapter 3
function blockSky(ctx, w, h, t, top = '#8FD3FF', bot = '#E8F7FF') {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.translate(w * 0.84, h * 0.18); ctx.rotate(t * 0.1); ctx.fillStyle = '#FFE680'; ctx.fillRect(-28, -28, 56, 56); ctx.restore();
}
function blocks(ctx, w, h, G, top = 'grass', fill = 'dirt') {
  const T = 44;
  for (let x = 0; x < w; x += T) { ctx.drawImage(blockSprite(top), x, G, T, T); for (let y = G + T; y < h; y += T) ctx.drawImage(blockSprite(fill), x, y, T, T); }
}
function blockHouse(ctx, x, G, T = 44) {
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) ctx.drawImage(blockSprite(r === 1 && c === 2 ? 'window' : r < 2 && c === 0 ? 'door' : 'planks'), x + c * T, G - (r + 1) * T, T, T);
  for (let c = -1; c < 5; c++) ctx.drawImage(blockSprite('roof'), x + c * T, G - 4 * T, T, T);
  for (let c = 0; c < 4; c++) ctx.drawImage(blockSprite('roof'), x + c * T, G - 5 * T, T, T);
}
function caveBg(ctx, w, h, t) {
  ctx.fillStyle = '#2A2038'; ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 70) for (let y = 0; y < h; y += 70) { ctx.fillStyle = (x + y) % 140 ? 'rgba(90,72,112,.6)' : 'rgba(110,90,136,.6)'; ctx.fillRect(x + 3, y + 3, 64, 64); }
  for (let i = 0; i < 14; i++) { ctx.fillStyle = ['#8CF0FF', '#FF8FC8', '#FFE066'][i % 3]; ctx.globalAlpha = 0.5 + Math.sin(t * 3 + i) * 0.4; ell(ctx, (i * 137) % w, (i * 71) % (h * 0.6), 5, 5); ctx.fill(); }
  ctx.globalAlpha = 1;
}
function firstUnicorn() { return UNICORNS[Unicorns.friends[0]] || UNICORNS.sparkle; }

// ---------- the stories ----------
// Each page: art(ctx, w, h, t) and a line of text (who says it, if anyone).
// a glass capsule glowing green, with someone asleep inside
function capsule(ctx, x, G, t, inside, flick = 0) {
  ctx.save();
  const on = flick ? (Math.sin(t * 30) > 0 ? 1 : 0.35) : 1;
  ctx.fillStyle = `rgba(124,232,163,${0.18 * on})`; ell(ctx, x, G - 90, 90, 120); ctx.fill();
  ctx.fillStyle = '#5A6470'; ctx.strokeStyle = OUT; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.rect(x - 62, G - 20, 124, 20); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.rect(x - 56, G - 210, 112, 16); ctx.fill(); ctx.stroke();
  if (inside) inside();
  ctx.fillStyle = `rgba(160,255,200,${0.22 * on + 0.1})`; ctx.fillRect(x - 54, G - 194, 108, 174);
  ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.strokeRect(x - 54, G - 194, 108, 174);
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(x - 44, G - 186, 10, 150);
  for (let i = 0; i < 5; i++) { const k = (t * 0.6 + i / 5) % 1; ctx.fillStyle = 'rgba(255,255,255,.6)'; ell(ctx, x - 30 + i * 14, G - 24 - k * 160, 3, 3); ctx.fill(); }
  ctx.restore();
}
function lab(ctx, w, h, t, G, dark = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, dark ? '#1E2A3A' : '#2E4A5A'); g.addColorStop(1, dark ? '#2C3E50' : '#4F7A86');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(i * w / 6 + 10, 0, 4, G); }
  ctx.fillStyle = '#3A4F5A'; ctx.fillRect(0, G, w, h - G); ctx.fillStyle = '#5FB7B0'; ctx.fillRect(0, G, w, 6);
}

export const STORIES = {
  // ======================= 🍌 CHAPTER 1: THE GREEN CAPSULE =======================
  ch1intro: {
    title: 'Chapter 1: The Green Capsule', music: 'lab', next: { scene: 'level', data: { level: 1 } },
    pages: [
      { text: 'Banana Haven is a sunny little town by the sea, where the bananas grow as big as boats. 🍌', art(ctx, w, h, t) { const G = h * 0.8; const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8FD3FF'); g.addColorStop(1, '#E8F7FF'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#4FA8E8'; ctx.fillRect(0, G - 30, w, 40); ctx.fillStyle = '#7FD17A'; ctx.fillRect(0, G, w, h - G); for (let i = 0; i < 5; i++) { const x = w * (0.12 + i * 0.19); ctx.fillStyle = ['#FFB3C7', '#FFE680', '#B79CFF', '#7FE3FF', '#FFB35A'][i]; ctx.fillRect(x - 40, G - 90, 80, 90); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.strokeRect(x - 40, G - 90, 80, 90); ctx.fillStyle = '#E25C5C'; ctx.beginPath(); ctx.moveTo(x - 48, G - 90); ctx.lineTo(x, G - 130); ctx.lineTo(x + 48, G - 90); ctx.closePath(); ctx.fill(); ctx.stroke(); } } },
      { text: 'On the hill sits Dr. Peel\'s lab. Every night its round windows glow a mysterious green… 💚', art(ctx, w, h, t) { const G = h * 0.8; night(ctx, w, h, t, G); ctx.fillStyle = '#5FB7B0'; ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.fillRect(w * 0.3, G - 200, w * 0.4, 200); ctx.strokeRect(w * 0.3, G - 200, w * 0.4, 200); for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(124,232,163,${0.6 + Math.sin(t * 2 + i) * 0.3})`; ell(ctx, w * (0.38 + i * 0.12), G - 120, 26, 26); ctx.fill(); ctx.stroke(); } } },
      { text: 'Inside, rows of glass capsules hum quietly. And in the very last one… YOU are fast asleep. 💤', art(ctx, w, h, t) { const G = h * 0.86; lab(ctx, w, h, t, G); [0.2, 0.5, 0.8].forEach((k, i) => capsule(ctx, w * k, G, t + i, i === 1 ? () => hero(ctx, w * k, G - 22, t, { scale: 0.9, anim: 'crouch' }) : null)); } },
      { text: 'Then one stormy night… CRACK! ⚡ Lightning hit the roof, and every capsule flickered.', art(ctx, w, h, t) { const G = h * 0.86; lab(ctx, w, h, t, G, 1); if ((t % 1.6) < 0.12) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(0, 0, w, h); } [0.2, 0.5, 0.8].forEach((k, i) => capsule(ctx, w * k, G, t + i, i === 1 ? () => hero(ctx, w * k, G - 22, t, { scale: 0.9, anim: 'crouch' }) : null, 1)); } },
      { who: 'hero', text: 'Your eyes popped open. A tiny sparkle danced on your {paw}. ✨ "Where am I? And… why is my {paw} TINGLING?"', art(ctx, w, h, t) { const G = h * 0.86; lab(ctx, w, h, t, G); capsule(ctx, w * 0.5, G, t, () => { hero(ctx, w * 0.5, G - 22, t, { scale: 0.9, anim: 'jump' }); for (let i = 0; i < 6; i++) { const a = t * 3 + i; ctx.fillStyle = '#FFF3A6'; ell(ctx, w * 0.5 + Math.cos(a) * 34, G - 120 + Math.sin(a) * 20, 3, 3); ctx.fill(); } }); } },
      { text: 'Somewhere outside, a whole world is waiting. There\'s only one way to find out what\'s going on… GET OUT! 🔧', art(ctx, w, h, t) { const G = h * 0.86; lab(ctx, w, h, t, G); capsule(ctx, w * 0.5, G, t, () => hero(ctx, w * 0.5, G - 22, t, { scale: 0.9, anim: 'cast' })); ctx.save(); ctx.translate(w * 0.75, G - 60); ctx.rotate(Math.sin(t * 3) * 0.3); ctx.fillStyle = '#B9C3D1'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.fillRect(-6, -40, 12, 60); ctx.strokeRect(-6, -40, 12, 60); ell(ctx, 0, -44, 16, 12); ctx.fill(); ctx.stroke(); ctx.restore(); } },
    ],
  },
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
  // ======================= 🧱 CHAPTER 3: THE BUILDER'S HEART =======================
  ch3intro: {
    title: "Chapter 3: The Builder's Heart", music: 'cubehaven', next: { scene: 'level', data: { level: 9 } },
    pages: [
      { who: 'twinkle', text: 'One night, Twinkle the star came to visit. "I found a new land on my star-map. Look! It\'s made of BLOCKS!" ⭐', art(ctx, w, h, t) { const G = h * 0.78; night(ctx, w, h, t, G); drawTwinkle(ctx, w * 0.62, h * 0.35 + Math.sin(t * 2) * 8, t, { scale: 2.2 }); hero(ctx, w * 0.3, G, t); buddy(ctx, w * 0.45, G, t, { facing: 1 }); } },
      { text: 'Far, far away was CUBEHAVEN, where the trees, the hills and even the sun are made of chunky, colourful blocks. 🧱', art(ctx, w, h, t) { const G = h * 0.72; blockSky(ctx, w, h, t); blocks(ctx, w, h, G); for (const [x, hh] of [[0.12, 3], [0.82, 4]]) { for (let i = 0; i < hh; i++) ctx.drawImage(blockSprite('log'), w * x, G - (i + 1) * 44, 44, 44); for (let dx = -1; dx <= 1; dx++) for (let dy = 0; dy < 2; dy++) ctx.drawImage(blockSprite('leaves'), w * x + dx * 44, G - (hh + 1 + dy) * 44, 44, 44); } blockHouse(ctx, w * 0.4, G); } },
      { text: 'At the heart of the town glowed the magic BUILDER\'S HEART, a pink crystal that helped everyone build anything they dreamed of. 💖', art(ctx, w, h, t) { const G = h * 0.8; blockSky(ctx, w, h, t, '#FFD3E8', '#FFF6E5'); blocks(ctx, w, h, G, 'brick', 'cobble'); drawShard(ctx, w * 0.5, h * 0.42, t, { scale: 3 }); drawMortar(ctx, w * 0.25, G, t, { scale: 1.3, happy: true }); drawPixel(ctx, w * 0.75, G, t, { scale: 1.3, happy: true, facing: -1 }); } },
      { text: 'But one stormy night… CRACK! The Heart fell and shattered into FOUR shards! ⚡', art(ctx, w, h, t) { const G = h * 0.8; blockSky(ctx, w, h, t, '#3B3570', '#6B5BA8'); blocks(ctx, w, h, G, 'brick', 'cobble'); if ((t % 2) < 0.15) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(0, 0, w, h); } for (let i = 0; i < 4; i++) { const a = i * 1.57 + t * 0.6; drawShard(ctx, w * 0.5 + Math.cos(a) * w * 0.25, h * 0.45 + Math.sin(a) * h * 0.15, t + i, { scale: 1.4 }); } } },
      { text: 'The pieces made a GIANT out of rocks: GRUMBLOCK! Everything he touched went CRUMBLE. And little dust-blob Crumblers came out to nibble the town. 🗿', art(ctx, w, h, t) { const G = h * 0.86; blockSky(ctx, w, h, t, '#4B3B7A', '#B48AC8'); blocks(ctx, w, h, G, 'cobble', 'stone'); drawGrumblock(ctx, w * 0.6, G, t, { scale: Math.min(1, h / 420), mood: 'grumpy', shards: 4, facing: -1 }); for (let i = 0; i < 3; i++) drawCrumbler(ctx, w * (0.15 + i * 0.1), G, t + i, { facing: 1 }); } },
      { who: 'hero', text: '"Cubehaven needs builders!" you said. "Come on, everyone. Let\'s go and help!" 💪', art(ctx, w, h, t) { const G = h * 0.78; night(ctx, w, h, t, G); drawTwinkle(ctx, w * 0.5, h * 0.3, t, { scale: 1.6 }); for (let i = 0; i < 6; i++) { ctx.strokeStyle = RAINBOW[i]; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(w * 0.5, G + 40, w * 0.35 - i * 10, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } hero(ctx, w * 0.36, G, t, { anim: 'jump', y: G - Math.abs(Math.sin(t * 4)) * 14 }); buddy(ctx, w * 0.64, G, t, { anim: 'jump', y: G - Math.abs(Math.sin(t * 4 + 1)) * 14 }); } },
    ],
  },
  caves: {
    title: 'Into the Deep', music: 'caves', next: { scene: 'map', data: { chapter: 3 } },
    pages: [
      { text: 'With a brand-new house, a robot friend and a head full of building ideas, the team set off for the Glimmer Caves. 🔦', art(ctx, w, h, t) { const G = h * 0.8; blockSky(ctx, w, h, t); blocks(ctx, w, h, G); blockHouse(ctx, w * 0.1, G); hero(ctx, w * 0.6, G, t, { anim: 'walk' }); drawPixel(ctx, w * 0.75, G, t, { scale: 1.2, happy: true }); drawMortar(ctx, w * 0.88, G, t, { scale: 1.1 }); } },
      { who: 'pixel', text: '"Beep! Shard signal: very deep. Light level: very dark. Bravery level: 100%!"', art(ctx, w, h, t) { const G = h * 0.84; caveBg(ctx, w, h, t); blocks(ctx, w, h, G, 'stone', 'stone'); drawPixel(ctx, w * 0.5, G, t, { scale: 2, happy: true }); } },
    ],
  },
  sky: {
    title: 'Up, Up and Away', music: 'sky', next: { scene: 'map', data: { chapter: 3 } },
    pages: [
      { text: 'The first shard glowed warm and pink. Pixel\'s sensors pointed UP… to islands floating in the sky! ☁️', art(ctx, w, h, t) { blockSky(ctx, w, h, t, '#6EC6FF', '#D8F1FF'); for (const [x, y] of [[0.2, 0.6], [0.55, 0.4], [0.85, 0.7]]) { for (let k = -2; k < 2; k++) ctx.drawImage(blockSprite('grass'), w * x + k * 40, h * y, 40, 40); for (let k = -1; k < 1; k++) ctx.drawImage(blockSprite('dirt'), w * x + k * 40, h * y + 40, 40, 40); } drawShard(ctx, w * 0.5, h * 0.75, t, { scale: 1.5 }); } },
      { who: 'hero', text: '"How do we get up THERE?" "We build our way up, of course!" laughed Master Mortar. 🪜', art(ctx, w, h, t) { const G = h * 0.8; blockSky(ctx, w, h, t); blocks(ctx, w, h, G); for (let i = 0; i < 5; i++) ctx.drawImage(blockSprite('planks'), w * 0.4 + i * 44, G - (i + 1) * 44, 44, 44); hero(ctx, w * 0.3, G, t); drawMortar(ctx, w * 0.15, G, t, { scale: 1.2, happy: true }); } },
    ],
  },
  ruins: {
    title: 'The Golden Desert', music: 'ruins', next: { scene: 'map', data: { chapter: 3 } },
    pages: [
      { text: 'Two shards! Captain Gust steered the balloon south, over the hot golden sand of the Sunstone Ruins. 🏜️', art(ctx, w, h, t) { const G = h * 0.86; blockSky(ctx, w, h, t, '#FFB36B', '#FFE3A3'); blocks(ctx, w, h, G, 'sand', 'sandstone'); drawBalloon(ctx, w * 0.5 + Math.sin(t) * 20, h * 0.75, t, { scale: Math.min(1.1, h / 420) }); } },
    ],
  },
  fortress: {
    title: "Grumblock's Fortress", music: 'grumblock', next: { scene: 'map', data: { chapter: 3 } },
    pages: [
      { text: 'Three shards… and one left. Far away on a dark hill stood Grumblock\'s crumbly fortress. STOMP… STOMP… 🏰', art(ctx, w, h, t) { const G = h * 0.86; blockSky(ctx, w, h, t, '#4B3B7A', '#B48AC8'); blocks(ctx, w, h, G, 'cobble', 'stone'); for (let c = 0; c < 6; c++) for (let r = 0; r < 4 + (c % 2); r++) ctx.drawImage(blockSprite('brick'), w * 0.55 + c * 40, G - (r + 1) * 40, 40, 40); drawGrumblock(ctx, w * 0.2, G, t, { scale: 0.45, facing: 1, shards: 0 }); } },
      { who: 'hero', text: '"We\'ve built houses, bridges and a whole balloon. Together, we can do ANYTHING!" said the whole team. 💪🧱', art(ctx, w, h, t) { const G = h * 0.84; blockSky(ctx, w, h, t); blocks(ctx, w, h, G); hero(ctx, w * 0.5, G, t, { anim: 'jump', y: G - Math.abs(Math.sin(t * 4)) * 12 }); drawMortar(ctx, w * 0.15, G, t, { happy: true }); drawPixel(ctx, w * 0.3, G, t, { happy: true }); drawRuby(ctx, w * 0.68, G, t, { happy: true, facing: -1 }); drawGust(ctx, w * 0.8, G, t, { happy: true, facing: -1 }); drawSandy(ctx, w * 0.93, G, t, { happy: true, facing: -1, scale: 0.8 }); } },
    ],
  },
  ch3finale: {
    title: 'Cubehaven Rebuilt', music: 'builders', next: { scene: 'ending', data: { chapter: 3 } },
    pages: [
      { text: 'The Builder\'s Heart shone brighter than ever, right in the middle of the brand-new town square. 💖', art(ctx, w, h, t) { const G = h * 0.84; blockSky(ctx, w, h, t, '#FFD3E8', '#FFF6E5'); blocks(ctx, w, h, G, 'brick', 'cobble'); blockHouse(ctx, w * 0.04, G, 36); blockHouse(ctx, w * 0.78, G, 36); drawShard(ctx, w * 0.5, h * 0.4, t, { scale: 3.2 }); } },
      { who: 'hero', text: 'Grumblock learned to build, very slowly and very carefully. He dropped a LOT of blocks. And every time, he tried again. 🗿💪', art(ctx, w, h, t) { const G = h * 0.88; blockSky(ctx, w, h, t); blocks(ctx, w, h, G); drawGrumblock(ctx, w * 0.6, G, t, { scale: Math.min(0.9, h / 460), mood: 'happy', facing: -1 }); for (let i = 0; i < 3; i++) ctx.drawImage(blockSprite('planks'), w * 0.25, G - (i + 1) * 40, 40, 40); hero(ctx, w * 0.15, G, t); } },
      { text: 'The Crumblers? Once they stopped being grumpy, they turned out to be EXCELLENT at sweeping up dust. 🧹💨', art(ctx, w, h, t) { const G = h * 0.8; blockSky(ctx, w, h, t); blocks(ctx, w, h, G); for (let i = 0; i < 5; i++) drawCrumbler(ctx, w * (0.15 + i * 0.17), G - Math.abs(Math.sin(t * 4 + i)) * 12, t + i, { facing: i % 2 ? -1 : 1 }); } },
      { text: 'There was a giant party with banana cake, sheep-fluff fireworks and a dance on the Friendship Bridge. 🎉🍌', art(ctx, w, h, t) { const G = h * 0.84; blockSky(ctx, w, h, t, '#7B4BD6', '#FFD3A8'); blocks(ctx, w, h, G); hero(ctx, w * 0.45, G, t, { anim: 'jump', y: G - Math.abs(Math.sin(t * 4)) * 16 }); drawMortar(ctx, w * 0.12, G - Math.abs(Math.sin(t * 4 + 1)) * 10, t, { happy: true }); drawRuby(ctx, w * 0.27, G - Math.abs(Math.sin(t * 4 + 2)) * 10, t, { happy: true }); drawPuffsheep(ctx, w * 0.6, G, t, { color: '#FF9FC4', anim: 'walk' }); drawPebble(ctx, w * 0.7, G, t, { anim: 'hop' }); drawGust(ctx, w * 0.84, G - Math.abs(Math.sin(t * 4 + 3)) * 10, t, { happy: true, facing: -1 }); for (let i = 0; i < 8; i++) { ctx.fillStyle = RAINBOW[i % 6]; ell(ctx, w * ((i * 0.13 + t * 0.05) % 1), h * 0.2 + Math.sin(t * 2 + i) * 30, 8, 8); ctx.fill(); } } },
      { who: 'hero', text: '"Mistakes can be fixed. We rebuild TOGETHER." And they did, every single day. THE END… for now! 🧱💖', art(ctx, w, h, t) { const G = h * 0.8; night(ctx, w, h, t, G); blockHouse(ctx, w * 0.36, G, 40); hero(ctx, w * 0.2, G, t); buddy(ctx, w * 0.8, G, t); drawShard(ctx, w * 0.5, h * 0.18, t, { scale: 1.2 }); } },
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
    const who = { mortar: '🦫 Master Mortar', pixel: '🤖 Pixel', glim: '👽 Princess Glim', zorg: '👽 Zorgax', twinkle: '⭐ Twinkle', peelr: '🧑‍🔬 Dr. Peel', hero: `${heroIcon(Save.data.hero)} ${Save.data.hero?.name || ''}`, unicorn: `🦄 ${firstUnicorn().name}` }[p.who] || '';
    n.querySelector('.who').textContent = who;
    n.querySelector('.who').classList.toggle('hidden', !who);
    n.querySelector('.txt').textContent = p.text.replaceAll('{paw}', heroPaw(Save.data.hero));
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
    const nx = this.data.replay ? { scene: 'map', data: {} } : this.story.next;   // 📖 re-read from the map: back to the map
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
