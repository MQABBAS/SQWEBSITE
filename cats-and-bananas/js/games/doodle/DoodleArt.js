// 🎨 Drawing doodles: strokes are painted once onto a small offscreen canvas (cached),
// so a drawn car or hat costs one drawImage per frame wherever it appears.
import { points, HAT_ANCHOR, HAT_SCALE } from './Doodle.js';

const OUT = '#3B2A1E';
const RES = 2;                 // offscreen pixels per lab unit (sharp on Retina screens)
const cache = new Map();       // key → { img, x0, y0, w, h }

// paint strokes straight onto a context (used by the lab while you draw, and for the cache)
export function paintStrokes(ctx, strokes, o = {}) {
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of strokes) {
    const p = s.p;
    if (!p || p.length < 2) continue;
    const path = () => {
      ctx.beginPath(); ctx.moveTo(p[0], p[1]);
      if (p.length === 2) ctx.lineTo(p[0] + 0.01, p[1]);
      for (let i = 2; i + 1 < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    };
    if (s.e) {
      // eraser: only works on the cached canvas (it rubs out what's under it)
      ctx.globalCompositeOperation = o.paper ? 'source-over' : 'destination-out';
      path(); ctx.lineWidth = s.s + 4; ctx.strokeStyle = o.paper || '#000'; ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      continue;
    }
    path(); ctx.lineWidth = s.s + 4; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.lineWidth = s.s; ctx.strokeStyle = s.c; ctx.stroke();
  }
  ctx.restore();
}

function box(strokes) {
  const pts = points(strokes.filter(s => !s.e));
  if (!pts.length) return null;
  const pad = Math.max(...strokes.map(s => s.s || 0)) / 2 + 4;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { x0: x0 - pad, y0: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
}

// the cached picture of a doodle (null when nothing is drawn)
export function doodleImage(key, strokes) {
  let c = cache.get(key);
  if (c !== undefined) return c;
  const b = box(strokes);
  if (!b || typeof document === 'undefined') { cache.set(key, null); return null; }
  const img = document.createElement('canvas');
  img.width = Math.max(1, Math.ceil(b.w * RES)); img.height = Math.max(1, Math.ceil(b.h * RES));
  const ctx = img.getContext('2d');
  ctx.scale(RES, RES); ctx.translate(-b.x0, -b.y0);
  paintStrokes(ctx, strokes);
  c = { img, ...b };
  if (cache.size > 40) cache.delete(cache.keys().next().value);
  cache.set(key, c);
  return c;
}
export const forget = key => { for (const k of cache.keys()) if (k.startsWith(key)) cache.delete(k); };

// a doodle car body, in the car's own coordinates (centre of the drawing = 0, 0)
export function drawDoodleCar(ctx, def) {
  const a = def.art; if (!a) return;
  const c = doodleImage(def.key || 'car', a.strokes || []);
  if (!c) {
    // nothing drawn: a plain block so you can still see the car
    ctx.beginPath(); ctx.roundRect(-def.w / 2, -def.h / 2, def.w, def.h, 8);
    ctx.fillStyle = def.color; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    return;
  }
  ctx.drawImage(c.img, (c.x0 - a.cx) * a.scale, (c.y0 - a.cy) * a.scale, c.w * a.scale, c.h * a.scale);
}

// a drawn hat, in the character's coordinates, with (0, 0) at the hat anchor on the head
export function drawDoodleHat(ctx, hat) {
  if (!hat) return;
  const c = doodleImage('hat:' + hat.id + ':' + (hat.v || 0), hat.strokes || []);
  if (!c) return;
  ctx.drawImage(c.img, (c.x0 - HAT_ANCHOR[0]) * HAT_SCALE, (c.y0 - HAT_ANCHOR[1]) * HAT_SCALE, c.w * HAT_SCALE, c.h * HAT_SCALE);
}
