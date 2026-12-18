import { CONFIG } from '../config.js';
import { OUTLINE as OUT, rng } from '../core/Renderer.js';

// 🧱 Chapter 3 blocks: a grid of chunky, rounded, pastel blocks you can break, collect and build with.
export const TILE = 40;
export const ROWS = 9;                       // rows above the ground line (row 0 sits on the ground)
const G = CONFIG.GROUND_Y;

// ---------- the block types ----------
// solid: you bump into it and stand on it · hard: seconds to break with bare paws
// pick: needs a ⛏️ pickaxe ('wood' or 'stone') · drop: what you get · light: glows in the dark
const WOOL = { White: '#FFFFFF', Pink: '#FF9FC4', Red: '#FF6B6B', Orange: '#FFB36B', Yellow: '#FFE066', Green: '#7CE8A3', Blue: '#7FC8FF', Purple: '#B79CFF' };
export const BLOCKS = {
  grass:     { name: 'Grassy Dirt', icon: '🟩', solid: true, hard: 0.35, drop: 'dirt' },
  dirt:      { name: 'Dirt', icon: '🟫', solid: true, hard: 0.3 },
  log:       { name: 'Log', icon: '🪵', solid: true, hard: 0.6 },
  leaves:    { name: 'Leaves', icon: '🍃', solid: true, hard: 0.15 },
  planks:    { name: 'Planks', icon: '🟧', solid: true, hard: 0.45 },
  stone:     { name: 'Stone', icon: '🪨', solid: true, hard: 1.1, pick: 'wood', drop: 'cobble' },
  cobble:    { name: 'Cobblestone', icon: '⬜', solid: true, hard: 1, pick: 'wood' },
  rubble:    { name: 'Rubble', icon: '🧱', solid: true, hard: 0.35, drop: 'cobble' },
  brick:     { name: 'Bricks', icon: '🧱', solid: true, hard: 1, pick: 'wood' },
  roof:      { name: 'Roof Tiles', icon: '🔺', solid: true, hard: 0.5 },
  glass:     { name: 'Glass', icon: '🔲', solid: true, hard: 0.3 },
  window:    { name: 'Window', icon: '🪟', solid: true, hard: 0.35 },
  sand:      { name: 'Sand', icon: '🟨', solid: true, hard: 0.3 },
  sandstone: { name: 'Sunstone', icon: '🟡', solid: true, hard: 0.8, pick: 'wood' },
  crystalOre:{ name: 'Crystal Rock', icon: '💎', solid: true, hard: 1.3, pick: 'stone', drop: 'crystal', light: 70 },
  bananaOre: { name: 'Banana Rock', icon: '🍌', solid: true, hard: 1, pick: 'wood', drop: 'cobble', coins: 15 },
  crystal:   { name: 'Crystal', icon: '💠', solid: true, hard: 0.5, light: 60 },
  lamp:      { name: 'Glow-Lamp', icon: '🏮', solid: true, hard: 0.25, light: 150 },
  cloud:     { name: 'Cloud Fluff', icon: '☁️', solid: true, hard: 0.15 },
  door:      { name: 'Door', icon: '🚪', solid: false, hard: 0.3 },
  bed:       { name: 'Bed', icon: '🛏️', solid: false, hard: 0.3 },
  ladder:    { name: 'Ladder', icon: '🪜', solid: false, hard: 0.25, climb: true },
  fence:     { name: 'Fence', icon: '🚧', solid: true, hard: 0.3 },
  pot:       { name: 'Flower Pot', icon: '🪴', solid: false, hard: 0.2 },
  rootstone: { name: 'Rootstone', icon: '⬛', solid: true, unbreakable: true },
  gate:      { name: 'Sun Gate', icon: '🚫', solid: true, unbreakable: true },
  push:      { name: 'Push Stone', icon: '🟤', solid: true, unbreakable: true, push: true },
  pushDone:  { name: 'Push Stone', icon: '🟤', solid: true, unbreakable: true },
};
for (const [c, hex] of Object.entries(WOOL)) BLOCKS['wool' + c] = { name: `${c} Wool`, icon: '🧶', solid: true, hard: 0.2, wool: hex };
export const WOOL_IDS = Object.keys(WOOL).map(c => 'wool' + c);
// 🍌 My Build World extras. Added AFTER the wool so the saved-world block numbers never shift.
BLOCKS.peelTrap = { name: 'Banana Peel Trap', icon: '🍌', solid: false, hard: 0.15, trap: true };   // banana zombies slip on it
BLOCKS.trunk = { name: 'Tree Trunk', icon: '🌳', solid: false, hard: 0.6, drop: 'log' };            // forest trees you can walk past

// characters used in level art and blueprints
export const LEGEND = {
  g: 'grass', d: 'dirt', L: 'log', f: 'leaves', p: 'planks', s: 'stone', c: 'cobble', r: 'roof', G: 'glass', W: 'window', b: 'brick',
  S: 'sand', T: 'sandstone', C: 'crystalOre', N: 'bananaOre', u: 'cloud', l: 'ladder', D: 'door', B: 'bed', F: 'fence', R: 'rootstone',
  P: 'push', m: 'lamp', o: 'pot', x: 'rubble', X: 'gate', k: 'crystal', t: 'trunk', e: 'peelTrap',
  w: 'woolWhite', 1: 'woolPink', 2: 'woolRed', 3: 'woolOrange', 4: 'woolYellow', 5: 'woolGreen', 6: 'woolBlue', 7: 'woolPurple',
};
// blueprint letters that accept more than one kind of block
const ACCEPT = {
  A: id => !!BLOCKS[id]?.wool,                          // any wool
  '*': id => !!BLOCKS[id]?.solid,                       // anything solid
  W: id => id === 'window' || id === 'glass',
  p: id => id === 'planks',
  T: id => id === 'sandstone' || id === 'sand',
  c: id => id === 'cobble' || id === 'stone' || id === 'brick',
};
export function blueprintWants(ch) { return ACCEPT[ch] ? null : LEGEND[ch]; }
export function blueprintOk(ch, id) { if (!id) return false; const f = ACCEPT[ch]; return f ? f(id) : LEGEND[ch] === id; }
export function blueprintPick(ch, inv) {
  // which block from your inventory fits this blueprint spot best
  const exact = LEGEND[ch];
  if (exact && !ACCEPT[ch]) return exact;
  if (exact && (inv?.[exact] || 0) > 0) return exact;
  const f = ACCEPT[ch];
  for (const id of Object.keys(BLOCKS)) if (f(id) && (inv?.[id] || 0) > 0) return id;
  return exact || (ch === 'A' ? 'woolWhite' : 'planks');
}

// order things appear in your hotbar
export const BLOCK_ORDER = ['planks', 'log', 'dirt', 'cobble', 'stone', 'brick', 'roof', 'window', 'glass', 'door', 'bed', 'ladder', 'fence', 'lamp', 'peelTrap', 'sand', 'sandstone', 'crystal', 'cloud', 'leaves', 'pot', ...WOOL_IDS];

// ---------- crafting recipes (at a 🔨 Workbench) ----------
export const RECIPES = [
  { id: 'planks', makes: 4, needs: { log: 1 }, text: 'Chop a log into planks' },
  { id: 'door', makes: 1, needs: { planks: 2 } },
  { id: 'ladder', makes: 3, needs: { planks: 2 } },
  { id: 'fence', makes: 3, needs: { planks: 2 } },
  { id: 'woodPick', tool: true, needs: { planks: 3, log: 1 }, text: 'Breaks stone' },
  { id: 'stonePick', tool: true, needs: { cobble: 3, planks: 1 }, text: 'Breaks crystal rock, and digs faster' },
  { id: 'lamp', makes: 2, needs: { crystal: 1, planks: 1 }, text: 'Lights up dark places' },
  { id: 'glass', makes: 2, needs: { sand: 2 } },
  { id: 'window', makes: 2, needs: { glass: 1, planks: 1 } },
  { id: 'brick', makes: 2, needs: { cobble: 2 } },
  { id: 'roof', makes: 3, needs: { brick: 1, planks: 1 } },
  { id: 'sandstone', makes: 2, needs: { sand: 2 } },
  { id: 'bed', makes: 1, needs: { woolWhite: 2, planks: 2 } },
  { id: 'pot', makes: 2, needs: { brick: 1 } },
  // 🍌 My Build World only (sandbox): bonk banana zombies happy
  { id: 'bananaBat', tool: true, sandbox: true, needs: { planks: 2, bananaOre: 1 }, text: 'Banana Strike! Bonk banana zombies until they turn happy' },
  { id: 'goldBat', tool: true, sandbox: true, needs: { bananaOre: 3, crystal: 1 }, text: 'A shiny bat with a longer reach' },
];
export const TOOLS = {
  woodPick: { name: 'Wooden Pickaxe', icon: '⛏️', tier: 1, speed: 1.6 },
  stonePick: { name: 'Stone Pickaxe', icon: '⛏️', tier: 2, speed: 2.4 },
  bananaBat: { name: 'Banana Bat', icon: '🍌', bat: 1, reach: 80 },
  goldBat: { name: 'Golden Banana Bat', icon: '🌟', bat: 2, reach: 115 },
};
export const itemInfo = id => BLOCKS[id] || TOOLS[id] || { name: id, icon: '❔' };

// ---------- drawing (each block is painted once onto a little canvas, then reused) ----------
const sprites = {};
export function blockSprite(id) {
  if (sprites[id]) return sprites[id];
  const c = document.createElement('canvas');
  c.width = c.height = TILE * 2;               // 2x for crisp phones
  const x = c.getContext('2d');
  x.scale(2, 2);
  paint(x, id);
  return (sprites[id] = c);
}

function box(ctx, fill, r = 6) {
  ctx.beginPath(); ctx.roundRect(1.5, 1.5, TILE - 3, TILE - 3, r);
  ctx.fillStyle = fill; ctx.fill();
}
function edge(ctx, r = 6) {
  ctx.beginPath(); ctx.roundRect(1.5, 1.5, TILE - 3, TILE - 3, r);
  ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
}
function shine(ctx) {
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.roundRect(5, 4, TILE - 14, 5, 3); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.08)';
  ctx.beginPath(); ctx.roundRect(4, TILE - 9, TILE - 8, 5, 3); ctx.fill();
}
function specks(ctx, color, n, seed, s = 2.5) {
  const r = rng(seed); ctx.fillStyle = color;
  for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(6 + r() * 28, 6 + r() * 28, s * (0.6 + r() * 0.6), 0, Math.PI * 2); ctx.fill(); }
}

function paint(ctx, id) {
  const B = BLOCKS[id];
  switch (id) {
    case 'grass':
      box(ctx, '#C98E5B'); specks(ctx, '#A8703F', 6, 3);
      ctx.fillStyle = '#7FD17A'; ctx.beginPath(); ctx.roundRect(1.5, 1.5, TILE - 3, 13, [6, 6, 2, 2]); ctx.fill();
      ctx.fillStyle = '#7FD17A'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(6 + i * 7, 14, 3.4, 0, Math.PI); ctx.fill(); }
      ctx.fillStyle = '#A8EB9E'; ctx.fillRect(6, 5, 18, 3);
      edge(ctx); break;
    case 'dirt': box(ctx, '#C98E5B'); specks(ctx, '#A8703F', 8, 5); shine(ctx); edge(ctx); break;
    case 'log':
      box(ctx, '#B07A4F', 4);
      ctx.strokeStyle = '#8C5A34'; ctx.lineWidth = 2;
      for (const lx of [10, 20, 30]) { ctx.beginPath(); ctx.moveTo(lx, 4); ctx.bezierCurveTo(lx - 3, 14, lx + 3, 26, lx, 36); ctx.stroke(); }
      edge(ctx, 4); break;
    case 'leaves':
      box(ctx, '#5DBB63', 10); specks(ctx, '#7FD17A', 9, 7, 4); specks(ctx, '#3F9A4A', 5, 9, 2.5);
      edge(ctx, 10); break;
    case 'planks':
      box(ctx, '#E7B57A', 4);
      ctx.strokeStyle = '#B9864C'; ctx.lineWidth = 2;
      for (const ly of [13, 26]) { ctx.beginPath(); ctx.moveTo(3, ly); ctx.lineTo(TILE - 3, ly); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(18, 2); ctx.lineTo(18, 13); ctx.moveTo(28, 13); ctx.lineTo(28, 26); ctx.moveTo(12, 26); ctx.lineTo(12, 38); ctx.stroke();
      ctx.fillStyle = '#9A6A3A'; for (const [a, b] of [[8, 7], [32, 20], [24, 32]]) { ctx.beginPath(); ctx.arc(a, b, 1.4, 0, 7); ctx.fill(); }
      edge(ctx, 4); break;
    case 'stone': box(ctx, '#B8B4C8'); specks(ctx, '#9792AD', 7, 11, 3.5); shine(ctx); edge(ctx); break;
    case 'cobble': case 'rubble': {
      box(ctx, id === 'rubble' ? '#A79D93' : '#C4C0D2', 4);
      const r = rng(id === 'rubble' ? 4 : 13);
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(74,59,42,.45)';
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.roundRect(4 + (i % 3) * 11 + r() * 2, 5 + Math.floor(i / 3) * 15 + r() * 2, 9, 11, 4); ctx.fillStyle = ['#D9D5E6', '#ACA7BF', '#C9C4D8'][i % 3]; if (id === 'rubble') ctx.fillStyle = ['#BDB2A6', '#958B80', '#A99E92'][i % 3]; ctx.fill(); ctx.stroke(); }
      edge(ctx, 4); break;
    }
    case 'brick':
      box(ctx, '#E8836B', 3); ctx.strokeStyle = '#FFE3D6'; ctx.lineWidth = 2;
      for (const ly of [13, 26]) { ctx.beginPath(); ctx.moveTo(2, ly); ctx.lineTo(TILE - 2, ly); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(20, 2); ctx.lineTo(20, 13); ctx.moveTo(10, 13); ctx.lineTo(10, 26); ctx.moveTo(30, 13); ctx.lineTo(30, 26); ctx.moveTo(20, 26); ctx.lineTo(20, 38); ctx.stroke();
      edge(ctx, 3); break;
    case 'roof':
      box(ctx, '#E85D75', 3); ctx.fillStyle = '#C94761';
      for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(6 + i * 10 + (row % 2) * 5, 12 + row * 12, 5, 0, Math.PI); ctx.fill(); }
      edge(ctx, 3); break;
    case 'glass': case 'window':
      ctx.fillStyle = 'rgba(190,232,255,.55)'; ctx.beginPath(); ctx.roundRect(1.5, 1.5, TILE - 3, TILE - 3, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(8, 26); ctx.lineTo(24, 10); ctx.moveTo(14, 32); ctx.lineTo(22, 24); ctx.stroke();
      if (id === 'window') { ctx.strokeStyle = '#B9864C'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, TILE - 8, TILE - 8); ctx.beginPath(); ctx.moveTo(20, 4); ctx.lineTo(20, 36); ctx.moveTo(4, 20); ctx.lineTo(36, 20); ctx.stroke(); }
      edge(ctx, 4); break;
    case 'sand': box(ctx, '#FFE3A3'); specks(ctx, '#F5C978', 10, 17, 2); shine(ctx); edge(ctx); break;
    case 'sandstone':
      box(ctx, '#F7C873', 3); ctx.fillStyle = '#E8AE52'; ctx.fillRect(3, 12, TILE - 6, 3); ctx.fillRect(3, 26, TILE - 6, 3);
      ctx.fillStyle = '#FFE3A3'; ctx.beginPath(); ctx.arc(20, 20, 4, 0, 7); ctx.fill();
      edge(ctx, 3); break;
    case 'crystalOre': case 'bananaOre':
      box(ctx, '#B8B4C8'); specks(ctx, '#9792AD', 5, 21, 3);
      for (const [a, b, s] of [[12, 13, 6], [27, 24, 7], [15, 30, 4]]) {
        ctx.save(); ctx.translate(a, b); ctx.rotate(0.4);
        ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.7, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.7, 0); ctx.closePath();
        ctx.fillStyle = id === 'crystalOre' ? '#8CF0FF' : '#FFE066'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OUT; ctx.stroke(); ctx.restore();
      }
      edge(ctx); break;
    case 'crystal':
      box(ctx, '#B5F5FF'); ctx.fillStyle = '#7FE3F5';
      ctx.beginPath(); ctx.moveTo(20, 4); ctx.lineTo(33, 20); ctx.lineTo(20, 36); ctx.lineTo(7, 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(17, 12); ctx.lineTo(22, 12); ctx.lineTo(15, 22); ctx.closePath(); ctx.fill();
      edge(ctx); break;
    case 'lamp':
      box(ctx, '#B9864C', 4);
      ctx.fillStyle = '#FFF3A6'; ctx.beginPath(); ctx.roundRect(8, 7, 24, 26, 8); ctx.fill();
      ctx.fillStyle = '#FFC233'; ctx.beginPath(); ctx.arc(20, 21, 6, 0, 7); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.roundRect(8, 7, 24, 26, 8); ctx.stroke();
      edge(ctx, 4); break;
    case 'cloud':
      ctx.fillStyle = '#FFFFFF';
      for (const [a, b, s] of [[12, 22, 11], [26, 20, 12], [20, 14, 10], [20, 27, 11]]) { ctx.beginPath(); ctx.arc(a, b, s, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#E3EEFF'; ctx.beginPath(); ctx.ellipse(20, 32, 15, 5, 0, 0, 7); ctx.fill();
      break;
    case 'door':
      ctx.fillStyle = '#C98E5B'; ctx.beginPath(); ctx.roundRect(5, 1, TILE - 10, TILE - 1, 3); ctx.fill();
      ctx.strokeStyle = '#9A6A3A'; ctx.lineWidth = 2; ctx.strokeRect(10, 6, 20, 12); ctx.strokeRect(10, 22, 20, 12);
      ctx.fillStyle = '#FFC233'; ctx.beginPath(); ctx.arc(28, 21, 2.5, 0, 7); ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.roundRect(5, 1, TILE - 10, TILE - 1, 3); ctx.stroke();
      break;
    case 'bed':
      ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
      ctx.fillStyle = '#B07A4F'; ctx.beginPath(); ctx.roundRect(1, 14, 6, 26, 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.roundRect(33, 20, 6, 20, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FF8FB1'; ctx.beginPath(); ctx.roundRect(4, 24, 32, 11, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(6, 18, 11, 8, 4); ctx.fill(); ctx.stroke();
      break;
    case 'ladder':
      ctx.strokeStyle = '#9A6A3A'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(9, 40); ctx.moveTo(31, 0); ctx.lineTo(31, 40); ctx.stroke();
      ctx.strokeStyle = '#C98E5B'; for (const ly of [7, 20, 33]) { ctx.beginPath(); ctx.moveTo(9, ly); ctx.lineTo(31, ly); ctx.stroke(); }
      break;
    case 'fence':
      ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.fillStyle = '#FFF1DC';
      ctx.beginPath(); ctx.roundRect(4, 12, 32, 6, 3); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.roundRect(4, 26, 32, 6, 3); ctx.fill(); ctx.stroke();
      for (const fx of [6, 26]) { ctx.beginPath(); ctx.moveTo(fx, 40); ctx.lineTo(fx, 8); ctx.lineTo(fx + 4, 3); ctx.lineTo(fx + 8, 8); ctx.lineTo(fx + 8, 40); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      break;
    case 'pot':
      ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
      ctx.fillStyle = '#5DBB63'; ctx.beginPath(); ctx.ellipse(14, 16, 6, 9, -0.4, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(26, 16, 6, 9, 0.4, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FF8FB1'; ctx.beginPath(); ctx.arc(20, 11, 6, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E8836B'; ctx.beginPath(); ctx.moveTo(9, 24); ctx.lineTo(31, 24); ctx.lineTo(28, 39); ctx.lineTo(12, 39); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case 'trunk':
      ctx.fillStyle = '#9C6A43'; ctx.beginPath(); ctx.roundRect(9, 0, 22, TILE, 3); ctx.fill();
      ctx.strokeStyle = '#7A4E2E'; ctx.lineWidth = 2;
      for (const lx of [15, 24]) { ctx.beginPath(); ctx.moveTo(lx, 2); ctx.bezierCurveTo(lx - 2, 14, lx + 2, 26, lx, 38); ctx.stroke(); }
      ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(9, TILE); ctx.moveTo(31, 0); ctx.lineTo(31, TILE); ctx.stroke();
      break;
    case 'peelTrap': {
      ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.lineJoin = 'round';
      // a squishy banana peel lying flat, its three flaps splayed out
      for (const [a, len] of [[-2.5, 15], [-0.65, 15], [-1.57, 11]]) {
        ctx.save(); ctx.translate(20, 33); ctx.rotate(a + Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(-5, 0); ctx.quadraticCurveTo(-6, -len * 0.7, 0, -len); ctx.quadraticCurveTo(6, -len * 0.7, 5, 0); ctx.closePath();
        ctx.fillStyle = '#FFE066'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#8A6142'; ctx.beginPath(); ctx.arc(0, -len + 1.5, 2, 0, 7); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#FFF6C8'; ctx.beginPath(); ctx.ellipse(20, 33, 8, 5, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.font = '700 9px sans-serif'; ctx.fillText('!', 18, 12);
      break;
    }
    case 'rootstone': box(ctx, '#6B6585', 4); specks(ctx, '#4F4A66', 7, 23, 3.5); edge(ctx, 4); break;
    case 'gate':
      box(ctx, '#E8AE52', 3); ctx.fillStyle = '#C98E3B';
      ctx.beginPath(); ctx.arc(20, 20, 10, 0, 7); ctx.fill();
      ctx.fillStyle = '#FFE066'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.arc(20 + Math.cos(a) * 14, 20 + Math.sin(a) * 14, 2.4, 0, 7); ctx.fill(); }
      ctx.beginPath(); ctx.arc(20, 20, 6, 0, 7); ctx.fill();
      edge(ctx, 3); break;
    case 'push': case 'pushDone':
      box(ctx, id === 'push' ? '#D4A55E' : '#9FE09A', 5); ctx.strokeStyle = 'rgba(74,59,42,.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(10, 20); ctx.lineTo(30, 20); ctx.moveTo(24, 14); ctx.lineTo(30, 20); ctx.lineTo(24, 26); ctx.moveTo(16, 14); ctx.lineTo(10, 20); ctx.lineTo(16, 26); ctx.stroke();
      shine(ctx); edge(ctx, 5); break;
    default:
      if (B?.wool) {
        box(ctx, B.wool, 9);
        ctx.fillStyle = 'rgba(255,255,255,.45)';
        for (const [a, b] of [[11, 12], [25, 10], [18, 22], [30, 26], [10, 30]]) { ctx.beginPath(); ctx.arc(a, b, 4.5, 0, 7); ctx.fill(); }
        edge(ctx, 9);
      } else { box(ctx, '#FF00FF'); edge(ctx); }
  }
}

// ---------- the grid ----------
export class BlockGrid {
  constructor(cols) {
    this.cols = cols;
    this.rows = ROWS;
    this.cells = new Array(cols * ROWS).fill(null);
    this.placed = new Set();     // cells the player built (Crumblers leave the rest alone)
    this.version = 0;
  }

  inside(c, r) { return c >= 0 && c < this.cols && r >= 0 && r < this.rows; }
  get(c, r) { return this.inside(c, r) ? this.cells[r * this.cols + c] : null; }
  set(c, r, id) { if (!this.inside(c, r)) return; this.cells[r * this.cols + c] = id || null; this.version++; }
  solid(c, r) { const id = this.get(c, r); return !!(id && BLOCKS[id]?.solid); }

  col(x) { return Math.floor(x / TILE); }
  row(y) { return Math.floor((G - y) / TILE); }
  cellAt(x, y) { return { c: this.col(x), r: this.row(y) }; }
  rect(c, r) { return { x: c * TILE, y: G - (r + 1) * TILE, w: TILE, h: TILE }; }

  // the top of the highest solid block in this column (or the ground line)
  surfaceY(x) {
    const c = this.col(x);
    for (let r = this.rows - 1; r >= 0; r--) if (this.solid(c, r)) return G - (r + 1) * TILE;
    return G;
  }

  // the floor you'd stand on near height y: the highest block top no more than one block above y
  floorNear(x, y) {
    const c = this.col(x);
    for (let r = this.rows - 1; r >= 0; r--) {
      if (!this.solid(c, r)) continue;
      const top = G - (r + 1) * TILE;
      if (top >= y - TILE - 1 && !this.solid(c, r + 1)) return top;
    }
    return G;
  }

  // the lowest place you could stand in this column (caves have a roof, so not the top)
  lowFloor(x) {
    const c = this.col(x);
    for (let r = 0; r < this.rows - 1; r++) if (!this.solid(c, r) && !this.solid(c, r + 1) && (r === 0 || this.solid(c, r - 1))) return G - r * TILE;
    return this.surfaceY(x);
  }

  ladderTop(c, r) { const a = this.get(c, r), b = this.get(c, r + 1); return !!(a && BLOCKS[a].climb && !(b && BLOCKS[b].climb)); }
  ladderAt(x, y) { const id = this.get(this.col(x), this.row(y)); return !!(id && BLOCKS[id]?.climb); }

  // Build from level art: lines top → bottom, `row` is the row of the TOP line.
  stamp(col, row, art, legend = LEGEND) {
    art.forEach((line, i) => {
      const r = row - i;
      for (let k = 0; k < line.length; k++) {
        const ch = line[k];
        if (ch === '.' || ch === ' ') continue;
        const id = ch === '_' ? null : legend[ch];
        if (id !== undefined) this.set(col + k, r, id);
      }
    });
  }

  // Keep a body (the hero) out of solid blocks. Body: x = middle, y = feet.
  // Little 1-block steps are climbed automatically, so stairs are easy to walk up.
  resolve(body, prevX, prevY, H = 72, W = 14) {
    let landed = false;
    body.hitCell = null;
    const solidIn = (c0, c1, yTop, yBot) => {
      const r0 = Math.max(0, this.row(yBot)), r1 = Math.min(this.rows - 1, this.row(yTop));
      for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) if (this.solid(c, r)) return { c, r };
      return null;
    };
    // --- sideways ---
    if (body.x !== prevX) {
      const right = body.x > prevX;
      const c0 = this.col(body.x - W), c1 = this.col(body.x + W - 0.01);
      const hit = solidIn(c0, c1, prevY - H + 2, prevY - 2);
      if (hit) {
        const top = G - (hit.r + 1) * TILE;
        // a small step? hop up onto it (only when walking, and only if there is room above)
        if (body.onGround && !BLOCKS[this.get(hit.c, hit.r)]?.push && top >= prevY - TILE - 1 && !solidIn(c0, c1, top - H + 2, top - 2) && !solidIn(this.col(prevX - W), this.col(prevX + W - 0.01), top - H + 2, prevY - H + 2)) {
          body.y = Math.min(body.y, top); prevY = body.y;
          body.stepT = 0.12;
        } else {
          // push back out of every block we walked into
          for (let k = 0; k < 3; k++) {
            const a = this.col(body.x - W), b = this.col(body.x + W - 0.01);
            const h2 = solidIn(a, b, prevY - H + 2, prevY - 2);
            if (!h2) break;
            body.x = right ? h2.c * TILE - W - 0.01 : (h2.c + 1) * TILE + W + 0.01;
            body.hitCell = h2;
          }
          body.hitBlock = true;
        }
      }
    }
    // --- up and down ---
    const c0 = this.col(body.x - W + 3), c1 = this.col(body.x + W - 3.01);
    if (body.y >= prevY) {
      let best = Infinity;
      const ladderOk = !body.laddering && !(body.dropT > 0);
      for (let c = c0; c <= c1; c++) for (let r = 0; r < this.rows; r++) {
        if (!this.solid(c, r) && !(ladderOk && this.ladderTop(c, r))) continue;
        const ty = G - (r + 1) * TILE;
        if (prevY <= ty + 0.5 && body.y >= ty && ty < best) best = ty;
      }
      if (best < Infinity) { body.y = best; landed = true; }
    } else {
      let best = -Infinity;
      for (let c = c0; c <= c1; c++) for (let r = 0; r < this.rows; r++) {
        if (!this.solid(c, r)) continue;
        const by = G - r * TILE;
        if (prevY - H >= by - 0.5 && body.y - H < by && by > best) best = by;
      }
      if (best > -Infinity) { body.y = best + H; if (body.vy < 0) body.vy = 0; }
    }
    return { landed };
  }

  // Does this body overlap the cell? (so you can't build inside yourself)
  overlaps(c, r, body, H = 72, W = 14) {
    const R = this.rect(c, r);
    return body.x + W > R.x && body.x - W < R.x + TILE && body.y > R.y && body.y - H < R.y + TILE;
  }

  // ---- save / load for the build world (run-length string) ----
  serialize() {
    const ids = Object.keys(BLOCKS);
    let out = '', prev = -2, run = 0;
    const flush = () => { if (run) out += `${prev}*${run},`; };
    for (const id of this.cells) {
      const k = id ? ids.indexOf(id) : -1;
      if (k === prev) run++; else { flush(); prev = k; run = 1; }
    }
    flush();
    return `${this.cols}|${out}`;
  }
  load(str) {
    if (!str) return false;
    const [cols, body] = str.split('|');
    if (+cols !== this.cols || !body) return false;
    const ids = Object.keys(BLOCKS);
    let i = 0;
    for (const part of body.split(',')) {
      if (!part) continue;
      const [k, n] = part.split('*').map(Number);
      for (let j = 0; j < n && i < this.cells.length; j++) this.cells[i++] = k >= 0 ? ids[k] || null : null;
    }
    this.version++;
    return true;
  }
}
