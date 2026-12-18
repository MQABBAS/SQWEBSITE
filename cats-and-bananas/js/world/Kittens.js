// 🐱 12 shy kittens hide around Lahore: a tail poking out from behind a tree, two eyes in a bush.
// Walk close to find them. Each one gives a coin and goes in the passport. No timer, no hurry.
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { OUTLINE as OUT, ell } from '../core/Renderer.js';
import { toast } from '../ui/Toast.js';
import { Economy } from '../systems/EconomySystem.js';

export const KITTEN_COUNT = 12;
const COATS = ['#F4A340', '#FFFFFF', '#5A4636', '#B8B8C0', '#2E2A33', '#E8C08A'];
export const KITTEN_NAMES = ['Mishmish', 'Billo', 'Chikoo', 'Pista', 'Kulfi', 'Laddoo', 'Toffee', 'Mithu', 'Badami', 'Gol Gappa', 'Jalebi', 'Chai'];

// pick 12 trees spread across the map (same ones every time: the city is built from a seed)
export function placeKittens(town) {
  const trees = [...town.trees].sort((a, b) => a.x - b.x), out = [];
  if (trees.length < KITTEN_COUNT) return out;
  const step = trees.length / KITTEN_COUNT;
  for (let i = 0; i < KITTEN_COUNT; i++) { const t = trees[Math.floor(i * step + step / 2)]; out.push({ i, x: t.x + 22, y: t.y + 4, coat: COATS[i % COATS.length], name: KITTEN_NAMES[i], side: i % 2 ? 1 : -1 }); }
  return out;
}
const save = () => { const g = (Save.data.games ||= {}).lahore ||= {}; return (g.kittens ||= []); };
export function checkKittens(list, me) {
  const got = save();
  for (const k of list) {
    if (got.includes(k.i) || Math.hypot(k.x - me.x, k.y - me.y) > 70) continue;
    got.push(k.i); Economy.add(10); Save.write(); Audio.sfx('meow');
    toast(got.length === KITTEN_COUNT ? `🐱 You found ALL ${KITTEN_COUNT} hidden kittens! They follow you in a happy line… then nap. 💤` : `🐱 You found ${k.name} hiding by a tree! (${got.length} of ${KITTEN_COUNT}) +10 🪙`, 'gold');
  }
}
export function drawKitten(ctx, k, t) {
  const found = save().includes(k.i), s = k.side;
  ctx.save(); ctx.translate(k.x, k.y); ctx.strokeStyle = OUT; ctx.lineWidth = 2;
  if (!found) {
    // only a peeking head and a swishing tail show
    ctx.save(); ctx.rotate(Math.sin(t * 3 + k.i) * 0.3); ctx.strokeStyle = k.coat; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6 * s, -4); ctx.quadraticCurveTo(-20 * s, -10, -16 * s, -22); ctx.stroke(); ctx.restore();
  }
  ctx.fillStyle = k.coat; ell(ctx, 0, -10, 9, 8); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-8, -14); ctx.lineTo(-6, -22); ctx.lineTo(-2, -16); ctx.moveTo(8, -14); ctx.lineTo(6, -22); ctx.lineTo(2, -16); ctx.fill(); ctx.stroke();
  ctx.fillStyle = k.coat === '#2E2A33' ? '#FFE06B' : '#2E2A33'; ell(ctx, -3, -10, 1.6, Math.abs(Math.sin(t * 0.8 + k.i)) < 0.08 ? 0.3 : 2); ell(ctx, 3, -10, 1.6, Math.abs(Math.sin(t * 0.8 + k.i)) < 0.08 ? 0.3 : 2); ctx.fill();
  if (found) { ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💛', 0, -26); }
  ctx.restore();
}
export const kittensFound = () => save().length;
