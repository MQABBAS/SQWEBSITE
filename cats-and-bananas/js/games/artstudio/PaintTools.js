// 🖌️ Paint Studio: the brushes, papers, colouring pages, stamps, shapes and the paint bucket.
// Everything draws straight onto plain 2D canvases, so the scene only has to move the pointer.

export const SIZES = { landscape: [1600, 1000], portrait: [1000, 1400], square: [1200, 1200], wide: [2000, 900] };
export const SIZE_NAMES = { landscape: '▭ Landscape', portrait: '▯ Portrait', square: '◻️ Square', wide: '▬ Banner' };

export const PALETTE = [
  '#000000', '#4A3B2A', '#7A7A7A', '#FFFFFF', '#E53935', '#FF6B8B', '#FF8FB1', '#FF9F43',
  '#FFB347', '#FFD84D', '#FFF59D', '#8BC34A', '#2E9E4A', '#7CE8A3', '#26C6DA', '#5BC0FF',
  '#1E63D6', '#283593', '#7E57C2', '#B79CFF', '#C2185B', '#8D6E63', '#F5CBA7', '#C68642',
];

// ---------- brushes ----------
// smooth: drawn as one path on the stroke layer (so see-through brushes never get darker where
// they overlap) · dab: dabs straight onto the paint layer as you move
export const BRUSHES = [
  { id: 'pen', icon: '🖊️', name: 'Pen', smooth: true },
  { id: 'pencil', icon: '✏️', name: 'Pencil', dab: true },
  { id: 'marker', icon: '🖍️', name: 'Marker', smooth: true, alpha: 0.55 },
  { id: 'crayon', icon: '🟠', name: 'Crayon', dab: true },
  { id: 'paint', icon: '🖌️', name: 'Paintbrush', dab: true },
  { id: 'water', icon: '💧', name: 'Watercolour', dab: true },
  { id: 'spray', icon: '💨', name: 'Spray can', dab: true },
  { id: 'chalk', icon: '🩶', name: 'Chalk', dab: true },
  { id: 'glitter', icon: '✨', name: 'Glitter', dab: true },
  { id: 'rainbow', icon: '🌈', name: 'Rainbow', smooth: true },
  { id: 'neon', icon: '💡', name: 'Neon', smooth: true },
  { id: 'callig', icon: '✒️', name: 'Calligraphy', dab: true },
  { id: 'pattern', icon: '💞', name: 'Pattern', dab: true },
  { id: 'eraser', icon: '🧽', name: 'Eraser', dab: true },
];

// a little seeded random so a brush looks the same when it's undone and redone
export function rnd(seed) { let x = (seed * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }

export function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export function rgbToHex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
export function shadeHex(h, k) { const [r, g, b] = hexToRgb(h); return k >= 0 ? rgbToHex(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k) : rgbToHex(r * (1 + k), g * (1 + k), b * (1 + k)); }
export const hsl = (hue, s = 90, l = 58) => `hsl(${((hue % 360) + 360) % 360},${s}%,${l}%)`;

// symmetry: a list of transforms (functions of a point) for the current mirror mode
export function mirrors(mode, W, H) {
  const id = p => p, cx = W / 2, cy = H / 2;
  if (mode === 'mirror') return [id, p => ({ ...p, x: W - p.x })];
  if (mode === 'quad') return [id, p => ({ ...p, x: W - p.x }), p => ({ ...p, y: H - p.y }), p => ({ ...p, x: W - p.x, y: H - p.y })];
  if (mode === 'kaleido') {
    const out = [];
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      for (const flip of [1, -1]) out.push(p => { const dx = p.x - cx, dy = (p.y - cy) * flip, c = Math.cos(a), s = Math.sin(a); return { ...p, x: cx + dx * c - dy * s, y: cy + dx * s + dy * c }; });
    }
    return out;
  }
  return [id];
}

// smooth brushes: draw the whole stroke (points) as one path onto ctx
export function smoothStroke(ctx, b, pts, o) {
  if (!pts.length) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const path = () => {
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 1) ctx.lineTo(pts[0].x + 0.1, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) { const m = { x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 }; ctx.quadraticCurveTo(pts[i].x, pts[i].y, m.x, m.y); }
    if (pts.length > 1) { const l = pts[pts.length - 1]; ctx.lineTo(l.x, l.y); }
  };
  if (b.id === 'rainbow') {
    // each piece of the line gets the next colour of the rainbow
    let dist = o.hue0 || 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], c = pts[i]; dist += Math.hypot(c.x - a.x, c.y - a.y);
      ctx.strokeStyle = hsl(dist * 0.6); ctx.lineWidth = o.size * (c.p || 1);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke();
    }
    if (pts.length === 1) { ctx.fillStyle = hsl(0); ctx.beginPath(); ctx.arc(pts[0].x, pts[0].y, o.size / 2, 0, 7); ctx.fill(); }
  } else if (b.id === 'neon') {
    path(); ctx.shadowColor = o.color; ctx.shadowBlur = o.size * 1.6; ctx.strokeStyle = o.color; ctx.lineWidth = o.size; ctx.stroke(); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = shadeHex(o.color, 0.75); ctx.lineWidth = Math.max(1.5, o.size * 0.35); ctx.stroke();
  } else {
    // pen pressure: a stylus makes the line thinner and thicker
    const press = pts.some(p => p.p != null && p.p !== 0.5);
    ctx.strokeStyle = o.color;
    if (press) { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], c = pts[i]; ctx.lineWidth = o.size * (0.3 + c.p * 1.4); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke(); } }
    else { path(); ctx.lineWidth = o.size; ctx.stroke(); }
  }
  ctx.restore();
}

// dab brushes: paint from point a to point c straight onto ctx
export function dabSegment(ctx, b, a, c, o) {
  const d = Math.hypot(c.x - a.x, c.y - a.y), r = o.rand, S = o.size;
  const spacing = { pencil: Math.max(1, S * 0.25), crayon: Math.max(1.5, S * 0.18), paint: Math.max(1, S * 0.08), water: Math.max(2, S * 0.18), spray: Math.max(2, S * 0.2), chalk: Math.max(1.5, S * 0.15), glitter: Math.max(2, S * 0.3), callig: 1, pattern: Math.max(14, S * 1.6), eraser: Math.max(1, S * 0.15) }[b.id] || 2;
  // carry the leftover distance so dabs stay evenly spaced between moves
  let t = o.carry || 0;
  const steps = [];
  while (t <= d) { const k = d ? t / d : 0; steps.push({ x: a.x + (c.x - a.x) * k, y: a.y + (c.y - a.y) * k }); t += spacing; }
  o.carry = t - d;
  const ang = Math.atan2(c.y - a.y, c.x - a.x), A = o.alpha;
  ctx.save();
  for (const p of steps) {
    o.travel = (o.travel || 0) + spacing;
    switch (b.id) {
      case 'pencil': {
        ctx.fillStyle = o.color; ctx.globalAlpha = A * (0.55 + r() * 0.35);
        const rr = Math.max(0.8, S * 0.5);
        for (let i = 0; i < 3; i++) ctx.fillRect(p.x + (r() - 0.5) * rr, p.y + (r() - 0.5) * rr, rr * 0.9, rr * 0.9);
        break;
      }
      case 'crayon': case 'chalk': {
        ctx.fillStyle = b.id === 'chalk' ? shadeHex(o.color, 0.15) : o.color;
        const n = Math.ceil(S * (b.id === 'chalk' ? 0.9 : 1.4));
        for (let i = 0; i < n; i++) { const aa = r() * 6.283, rad = Math.sqrt(r()) * S / 2, sz = 1 + r() * (S / 10); ctx.globalAlpha = A * (b.id === 'chalk' ? 0.35 : 0.5) * (0.5 + r() * 0.5); ctx.fillRect(p.x + Math.cos(aa) * rad, p.y + Math.sin(aa) * rad, sz, sz); }
        break;
      }
      case 'paint': {
        // a bristle brush: lots of thin lines side by side, each a slightly different shade
        o.bristles ||= Array.from({ length: Math.max(5, Math.round(S / 2.5)) }, () => ({ off: r() - 0.5, sh: (r() - 0.5) * 0.3, w: 0.6 + r() * 0.8 }));
        const nx = -Math.sin(ang), ny = Math.cos(ang);
        for (const br of o.bristles) {
          const x = p.x + nx * br.off * S, y = p.y + ny * br.off * S;
          ctx.fillStyle = shadeHex(o.color, br.sh); ctx.globalAlpha = A * 0.8;
          ctx.beginPath(); ctx.arc(x, y, Math.max(0.8, S / 12 * br.w), 0, 6.283); ctx.fill();
        }
        break;
      }
      case 'water': {
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, S / 2), [R, G, B] = hexToRgb(o.color);
        g.addColorStop(0, `rgba(${R},${G},${B},${0.09 * A})`); g.addColorStop(0.75, `rgba(${R},${G},${B},${0.06 * A})`); g.addColorStop(1, `rgba(${R},${G},${B},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x + (r() - 0.5) * S * 0.15, p.y + (r() - 0.5) * S * 0.15, S / 2, 0, 6.283); ctx.fill();
        break;
      }
      case 'spray': {
        ctx.fillStyle = o.color;
        for (let i = 0; i < S * 0.8; i++) { const aa = r() * 6.283, rad = r() * S; ctx.globalAlpha = A * (0.4 + r() * 0.5); ctx.fillRect(p.x + Math.cos(aa) * rad, p.y + Math.sin(aa) * rad, 1.4, 1.4); }
        break;
      }
      case 'glitter': {
        for (let i = 0; i < 4; i++) {
          const aa = r() * 6.283, rad = r() * S * 0.7, x = p.x + Math.cos(aa) * rad, y = p.y + Math.sin(aa) * rad, k = r();
          ctx.globalAlpha = A; ctx.fillStyle = k < 0.15 ? '#FFFFFF' : shadeHex(o.color, (r() - 0.4) * 0.8);
          if (k < 0.12) sparkle(ctx, x, y, 2 + r() * S * 0.25); else { ctx.beginPath(); ctx.arc(x, y, 0.8 + r() * Math.max(1, S / 9), 0, 6.283); ctx.fill(); }
        }
        break;
      }
      case 'callig': {
        // a flat nib held at 45°: thin going one way, fat going the other
        const nib = Math.PI / 4, w = S, dx = Math.cos(nib) * w / 2, dy = Math.sin(nib) * w / 2;
        ctx.fillStyle = o.color; ctx.globalAlpha = A;
        const q = o.lastNib || p;
        ctx.beginPath(); ctx.moveTo(q.x - dx, q.y - dy); ctx.lineTo(q.x + dx, q.y + dy); ctx.lineTo(p.x + dx, p.y + dy); ctx.lineTo(p.x - dx, p.y - dy); ctx.closePath(); ctx.fill();
        o.lastNib = p;
        break;
      }
      case 'pattern': {
        ctx.globalAlpha = A;
        const col = o.patternRainbow ? hsl(o.travel * 0.8) : o.color;
        drawStamp(ctx, o.stamp || 'heart', p.x, p.y, S * 1.2, (r() - 0.5) * 0.6, col);
        break;
      }
      case 'eraser': {
        ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = A;
        ctx.beginPath(); ctx.arc(p.x, p.y, S / 2, 0, 6.283); ctx.fill();
        break;
      }
    }
  }
  ctx.restore();
}
function sparkle(ctx, x, y, s) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? s * 0.3 : s; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}

// ---------- stamps ----------
export const STAMPS = ['star', 'heart', 'flower', 'paw', 'banana', 'cloud', 'sun', 'moon', 'leaf', 'bubble', 'note', 'bolt'];
export const STAMP_ICONS = { star: '⭐', heart: '❤️', flower: '🌼', paw: '🐾', banana: '🍌', cloud: '☁️', sun: '☀️', moon: '🌙', leaf: '🍃', bubble: '🫧', note: '🎵', bolt: '⚡' };
export const STICKERS = ['🐱', '🐶', '🐰', '🦄', '🐟', '🦋', '🐞', '🌸', '🌳', '🌈', '🏠', '🚀', '🚗', '🎈', '🍕', '🍦', '🍌', '👑', '💎', '⚽'];

export function drawStamp(ctx, kind, x, y, s, rot, col) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.fillStyle = col; ctx.strokeStyle = col;
  const R = s / 2;
  ctx.beginPath();
  switch (kind) {
    case 'star': for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? R * 0.45 : R; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); break;
    case 'heart': ctx.moveTo(0, R * 0.85); ctx.bezierCurveTo(-R * 1.3, -R * 0.1, -R * 0.55, -R * 1.05, 0, -R * 0.4); ctx.bezierCurveTo(R * 0.55, -R * 1.05, R * 1.3, -R * 0.1, 0, R * 0.85); ctx.fill(); break;
    case 'flower':
      for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; ctx.beginPath(); ctx.ellipse(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, R * 0.42, R * 0.3, a, 0, 6.283); ctx.fill(); }
      ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.arc(0, 0, R * 0.3, 0, 6.283); ctx.fill(); break;
    case 'paw':
      ctx.ellipse(0, R * 0.25, R * 0.5, R * 0.4, 0, 0, 6.283); ctx.fill();
      for (const [px, py] of [[-0.55, -0.25], [-0.2, -0.6], [0.2, -0.6], [0.55, -0.25]]) { ctx.beginPath(); ctx.ellipse(px * R, py * R, R * 0.18, R * 0.24, 0, 0, 6.283); ctx.fill(); }
      break;
    case 'banana': ctx.lineCap = 'round'; ctx.lineWidth = R * 0.5; ctx.arc(0, -R * 0.6, R * 1.1, Math.PI * 0.25, Math.PI * 0.75); ctx.stroke(); break;
    case 'cloud': for (const [cx, cy, cr] of [[-0.45, 0.1, 0.4], [0, -0.15, 0.5], [0.45, 0.1, 0.4], [0, 0.2, 0.4]]) { ctx.moveTo(cx * R + cr * R, cy * R); ctx.arc(cx * R, cy * R, cr * R, 0, 6.283); } ctx.fill(); break;
    case 'sun': ctx.arc(0, 0, R * 0.5, 0, 6.283); ctx.fill(); ctx.lineWidth = R * 0.12; ctx.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * 0.68, Math.sin(a) * R * 0.68); ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); ctx.stroke(); } break;
    case 'moon': ctx.arc(0, 0, R, 0.6, Math.PI * 2 - 0.6, false); ctx.arc(R * 0.45, 0, R * 0.75, Math.PI * 2 - 0.9, 0.9, true); ctx.closePath(); ctx.fill(); break;
    case 'leaf': ctx.moveTo(0, R); ctx.quadraticCurveTo(-R, 0, 0, -R); ctx.quadraticCurveTo(R, 0, 0, R); ctx.fill(); break;
    case 'bubble': ctx.lineWidth = Math.max(1.5, R * 0.12); ctx.arc(0, 0, R * 0.85, 0, 6.283); ctx.stroke(); ctx.beginPath(); ctx.arc(-R * 0.35, -R * 0.35, R * 0.15, 0, 6.283); ctx.fill(); break;
    case 'note': ctx.ellipse(-R * 0.25, R * 0.5, R * 0.35, R * 0.26, -0.4, 0, 6.283); ctx.fill(); ctx.fillRect(R * 0.02, -R * 0.9, R * 0.14, R * 1.4); ctx.beginPath(); ctx.moveTo(R * 0.16, -R * 0.9); ctx.quadraticCurveTo(R * 0.7, -R * 0.6, R * 0.5, -R * 0.15); ctx.lineWidth = R * 0.14; ctx.stroke(); break;
    case 'bolt': ctx.moveTo(R * 0.2, -R); ctx.lineTo(-R * 0.5, R * 0.1); ctx.lineTo(0, R * 0.1); ctx.lineTo(-R * 0.2, R); ctx.lineTo(R * 0.5, -R * 0.15); ctx.lineTo(0, -R * 0.15); ctx.closePath(); ctx.fill(); break;
  }
  ctx.restore();
}
export function drawSticker(ctx, emoji, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  ctx.font = `${Math.round(s)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 0, s * 0.05); ctx.restore();
}

// ---------- shapes ----------
export const SHAPES = [
  { id: 'line', icon: '➖' }, { id: 'rect', icon: '⬛' }, { id: 'oval', icon: '⚫' }, { id: 'tri', icon: '🔺' },
  { id: 'star', icon: '⭐' }, { id: 'heart', icon: '❤️' }, { id: 'arrow', icon: '➡️' },
];
export function drawShape(ctx, kind, a, b, o) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = o.color; ctx.fillStyle = o.color; ctx.lineWidth = o.size;
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y), cx = x + w / 2, cy = y + h / 2;
  ctx.beginPath();
  if (kind === 'line') { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore(); return; }
  if (kind === 'arrow') {
    const ang = Math.atan2(b.y - a.y, b.x - a.x), head = Math.max(o.size * 3, Math.hypot(b.x - a.x, b.y - a.y) * 0.25);
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.moveTo(b.x - Math.cos(ang - 0.5) * head, b.y - Math.sin(ang - 0.5) * head); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x - Math.cos(ang + 0.5) * head, b.y - Math.sin(ang + 0.5) * head);
    ctx.stroke(); ctx.restore(); return;
  }
  if (kind === 'rect') ctx.rect(x, y, w, h);
  if (kind === 'oval') ctx.ellipse(cx, cy, w / 2 || 0.5, h / 2 || 0.5, 0, 0, 6.283);
  if (kind === 'tri') { ctx.moveTo(cx, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); }
  if (kind === 'star') { for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? 0.45 : 1; ctx.lineTo(cx + Math.cos(an) * w / 2 * k, cy + Math.sin(an) * h / 2 * k); } ctx.closePath(); }
  if (kind === 'heart') { ctx.moveTo(cx, y + h); ctx.bezierCurveTo(x - w * 0.15, cy - h * 0.05, x + w * 0.2, y - h * 0.15, cx, y + h * 0.28); ctx.bezierCurveTo(x + w * 0.8, y - h * 0.15, x + w * 1.15, cy - h * 0.05, cx, y + h); }
  if (o.filled) ctx.fill(); else ctx.stroke();
  ctx.restore();
}

// ---------- papers (the background layer) ----------
export const PAPERS = [
  { id: 'white', name: 'White paper', icon: '⬜' }, { id: 'cream', name: 'Sketchbook', icon: '📒' }, { id: 'lined', name: 'Notebook', icon: '📓' },
  { id: 'grid', name: 'Squared', icon: '🔲' }, { id: 'dots', name: 'Dotted', icon: '⚪' }, { id: 'kraft', name: 'Brown paper', icon: '🟫' },
  { id: 'canvas', name: 'Art canvas', icon: '🖼️' }, { id: 'watercolour', name: 'Watercolour paper', icon: '💧' }, { id: 'chalk', name: 'Chalkboard', icon: '🟩' },
  { id: 'black', name: 'Black card', icon: '⬛' }, { id: 'pink', name: 'Pink card', icon: '🩷' }, { id: 'mint', name: 'Mint card', icon: '🩵' },
  { id: 'sky', name: 'Blue sky', icon: '🌤️' }, { id: 'sunset', name: 'Sunset', icon: '🌅' }, { id: 'night', name: 'Starry night', icon: '🌌' }, { id: 'clear', name: 'See-through', icon: '🫥' },
];
function noise(ctx, W, H, n, col, seed, a = 0.08, sz = 2) { const r = rnd(seed); ctx.fillStyle = col; for (let i = 0; i < n; i++) { ctx.globalAlpha = a * (0.4 + r()); ctx.fillRect(r() * W, r() * H, sz * r() + 0.5, sz * r() + 0.5); } ctx.globalAlpha = 1; }
export function drawPaper(ctx, id, W, H) {
  ctx.save(); ctx.clearRect(0, 0, W, H);
  const fill = c => { ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); };
  const grad = (stops) => { const g = ctx.createLinearGradient(0, 0, 0, H); stops.forEach(([k, c]) => g.addColorStop(k, c)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
  const area = W * H / 1e6;
  switch (id) {
    case 'white': fill('#FFFFFF'); break;
    case 'cream': fill('#FBF5E6'); noise(ctx, W, H, 9000 * area, '#B9A77E', 3, 0.12); break;
    case 'lined': fill('#FFFFFF'); ctx.strokeStyle = '#A7CBEA'; ctx.lineWidth = 2; for (let y = 120; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); } ctx.strokeStyle = '#F2A1A1'; ctx.beginPath(); ctx.moveTo(110, 0); ctx.lineTo(110, H); ctx.stroke(); break;
    case 'grid': fill('#FFFFFF'); ctx.strokeStyle = '#CFE0F0'; ctx.lineWidth = 1.5; for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); } break;
    case 'dots': fill('#FFFFFF'); ctx.fillStyle = '#C3CFDA'; for (let x = 20; x < W; x += 40) for (let y = 20; y < H; y += 40) { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.283); ctx.fill(); } break;
    case 'kraft': fill('#C9A16B'); noise(ctx, W, H, 14000 * area, '#7A5530', 5, 0.18, 3); { const r = rnd(9); ctx.strokeStyle = 'rgba(90,60,30,.12)'; ctx.lineWidth = 1; for (let i = 0; i < 300 * area; i++) { const x = r() * W, y = r() * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 10); ctx.stroke(); } } break;
    case 'canvas': fill('#F6F1E4'); ctx.strokeStyle = 'rgba(150,130,90,.16)'; ctx.lineWidth = 1; for (let x = 0; x < W; x += 5) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += 5) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); } noise(ctx, W, H, 4000 * area, '#8C7A55', 4, 0.1); break;
    case 'watercolour': fill('#FFFDF8'); noise(ctx, W, H, 16000 * area, '#9C9480', 7, 0.1, 4); break;
    case 'chalk': fill('#2F4A3A'); noise(ctx, W, H, 9000 * area, '#FFFFFF', 11, 0.05, 6); { const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7); g.addColorStop(0, 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); } break;
    case 'black': fill('#151519'); break;
    case 'pink': fill('#FFE1EC'); break;
    case 'mint': fill('#DDF6EC'); break;
    case 'sky': grad([[0, '#7EC8FF'], [1, '#E8F7FF']]); break;
    case 'sunset': grad([[0, '#5B4BB0'], [0.45, '#FF7A8A'], [1, '#FFD27A']]); break;
    case 'night': grad([[0, '#0B1340'], [1, '#2B2A6B']]); { const r = rnd(21); ctx.fillStyle = '#FFFFFF'; for (let i = 0; i < 400 * area; i++) { ctx.globalAlpha = 0.3 + r() * 0.7; ctx.beginPath(); ctx.arc(r() * W, r() * H, r() * 2 + 0.4, 0, 6.283); ctx.fill(); } ctx.globalAlpha = 1; } break;
    case 'clear': { const s = 40; for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) { ctx.fillStyle = ((x + y) / s) % 2 ? '#E9E9EF' : '#FFFFFF'; ctx.fillRect(x, y, s, s); } break; }
  }
  ctx.restore();
}
export const DARK_PAPERS = new Set(['chalk', 'black', 'night', 'sunset']);

// ---------- colouring pages (outlines on top that colours go underneath) ----------
export const PAGES = [
  { id: 'none', name: 'Blank', icon: '📄' }, { id: 'cat', name: 'Cat', icon: '🐱' }, { id: 'house', name: 'House', icon: '🏠' },
  { id: 'fish', name: 'Fish', icon: '🐟' }, { id: 'flower', name: 'Flowers', icon: '🌷' }, { id: 'rocket', name: 'Rocket', icon: '🚀' },
  { id: 'butterfly', name: 'Butterfly', icon: '🦋' }, { id: 'castle', name: 'Castle', icon: '🏰' }, { id: 'mandala', name: 'Pattern', icon: '🔆' },
];
export function drawPage(ctx, id, W, H, ink = '#222222') {
  ctx.clearRect(0, 0, W, H);
  if (id === 'none') return;
  const s = Math.min(W, H) / 1000;
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(s, s);
  ctx.strokeStyle = ink; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const L = (...p) => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.stroke(); };
  const O = (x, y, rx, ry, a = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, a, 0, 6.283); ctx.stroke(); };
  const P = (...p) => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); ctx.stroke(); };
  switch (id) {
    case 'cat':
      O(0, 180, 250, 220); O(0, -170, 210, 180);
      P(-190, -250, -170, -430, -60, -330); P(190, -250, 170, -430, 60, -330);
      O(-80, -190, 34, 44); O(80, -190, 34, 44); P(-22, -110, 22, -110, 0, -82);
      L(0, -82, 0, -55); ctx.beginPath(); ctx.arc(-30, -55, 30, 0, Math.PI); ctx.stroke(); ctx.beginPath(); ctx.arc(30, -55, 30, 0, Math.PI); ctx.stroke();
      L(-90, -100, -260, -130); L(-90, -80, -260, -70); L(90, -100, 260, -130); L(90, -80, 260, -70);
      ctx.beginPath(); ctx.moveTo(240, 260); ctx.bezierCurveTo(420, 260, 420, 40, 330, 0); ctx.stroke();
      O(-110, 380, 80, 34); O(110, 380, 80, 34); O(0, 160, 90, 110);
      break;
    case 'house':
      P(-330, -40, 330, -40, 330, 380, -330, 380); P(-380, -40, 0, -380, 380, -40);
      P(-60, 380, -60, 160, 60, 160, 60, 380); O(30, 270, 8, 8);
      P(-270, 40, -130, 40, -130, 160, -270, 160); L(-200, 40, -200, 160); L(-270, 100, -130, 100);
      P(130, 40, 270, 40, 270, 160, 130, 160); L(200, 40, 200, 160); L(130, 100, 270, 100);
      P(170, -250, 250, -250, 250, -110, 170, -190);
      O(-300, -380, 90, 50); O(-220, -400, 70, 45);
      L(-480, 380, 480, 380); for (let x = -470; x < 480; x += 50) L(x, 380, x + 15, 340);
      break;
    case 'fish':
      ctx.beginPath(); ctx.moveTo(-300, 0); ctx.bezierCurveTo(-150, -260, 200, -260, 300, 0); ctx.bezierCurveTo(200, 260, -150, 260, -300, 0); ctx.stroke();
      P(-300, 0, -450, -170, -420, 0, -450, 170);
      ctx.beginPath(); ctx.moveTo(-40, -185); ctx.quadraticCurveTo(60, -330, 140, -170); ctx.stroke();
      O(190, -40, 30, 30); ctx.beginPath(); ctx.arc(220, 50, 40, 0.4, 1.8); ctx.stroke();
      for (const x of [-170, -70, 30]) { ctx.beginPath(); ctx.arc(x, 0, 120, -0.9, 0.9); ctx.stroke(); }
      O(330, -260, 26, 26); O(380, -360, 18, 18); O(350, -430, 12, 12);
      L(-480, 380, -440, 250, -420, 380); L(380, 380, 420, 230, 450, 380);
      break;
    case 'flower':
      for (const [fx, fy, k] of [[-260, -60, 1], [60, -220, 1.2], [300, 0, 0.9]]) {
        ctx.save(); ctx.translate(fx, fy); ctx.scale(k, k);
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; O(Math.cos(a) * 85, Math.sin(a) * 85, 70, 45, a); }
        O(0, 0, 55, 55); ctx.restore();
        L(fx, fy + 70 * k, fx + 10, 420);
        ctx.beginPath(); ctx.ellipse(fx + 60, fy + 250, 70, 28, -0.5, 0, 6.283); ctx.stroke();
      }
      L(-480, 420, 480, 420);
      break;
    case 'rocket':
      ctx.beginPath(); ctx.moveTo(0, -420); ctx.bezierCurveTo(180, -260, 160, 120, 120, 260); ctx.lineTo(-120, 260); ctx.bezierCurveTo(-160, 120, -180, -260, 0, -420); ctx.stroke();
      O(0, -120, 70, 70); O(0, -120, 45, 45);
      P(-120, 120, -260, 300, -130, 260); P(120, 120, 260, 300, 130, 260); L(-120, 160, 120, 160);
      P(-80, 260, 0, 440, 80, 260); P(-40, 260, 0, 360, 40, 260);
      for (const [sx, sy] of [[-380, -300], [360, -200], [-330, 200], [380, 330]]) { L(sx - 30, sy, sx + 30, sy); L(sx, sy - 30, sx, sy + 30); }
      O(-330, -60, 40, 40); ctx.beginPath(); ctx.ellipse(-330, -60, 80, 20, -0.3, 0, 6.283); ctx.stroke();
      break;
    case 'butterfly':
      O(0, 0, 30, 230);  O(0, -270, 50, 50);
      ctx.beginPath(); ctx.moveTo(-20, -310); ctx.quadraticCurveTo(-90, -430, -150, -410); ctx.stroke(); ctx.beginPath(); ctx.moveTo(20, -310); ctx.quadraticCurveTo(90, -430, 150, -410); ctx.stroke();
      for (const sx of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(sx * 30, -120); ctx.bezierCurveTo(sx * 300, -440, sx * 470, -160, sx * 30, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sx * 30, 20); ctx.bezierCurveTo(sx * 400, 0, sx * 330, 320, sx * 30, 150); ctx.stroke();
        O(sx * 210, -200, 60, 60); O(sx * 190, 120, 45, 45); O(sx * 120, -80, 26, 26);
      }
      break;
    case 'castle':
      P(-300, -60, 300, -60, 300, 400, -300, 400);
      for (const tx of [-400, 300]) { P(tx, -200, tx + 100, -200, tx + 100, 400, tx, 400); P(tx - 20, -200, tx + 50, -330, tx + 120, -200); L(tx + 50, -330, tx + 50, -420); P(tx + 50, -420, tx + 120, -395, tx + 50, -370); }
      for (let x = -300; x < 300; x += 75) P(x, -60, x, -110, x + 40, -110, x + 40, -60);
      ctx.beginPath(); ctx.moveTo(-90, 400); ctx.lineTo(-90, 200); ctx.arc(0, 200, 90, Math.PI, 0); ctx.lineTo(90, 400); ctx.stroke();
      for (const wx of [-210, 160]) { ctx.beginPath(); ctx.moveTo(wx, 120); ctx.lineTo(wx, 50); ctx.arc(wx + 25, 50, 25, Math.PI, 0); ctx.lineTo(wx + 50, 120); ctx.closePath(); ctx.stroke(); }
      L(-480, 400, 480, 400);
      break;
    case 'mandala':
      for (const r of [80, 200, 330, 440]) O(0, 0, r, r);
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.save(); ctx.rotate(a); O(0, -140, 34, 60); O(0, -265, 50, 50); ctx.beginPath(); ctx.moveTo(-60, -340); ctx.quadraticCurveTo(0, -470, 60, -340); ctx.stroke(); ctx.restore(); }
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.save(); ctx.rotate(a); P(0, -80, 18, -40, 0, 0, -18, -40); ctx.restore(); }
      break;
  }
  ctx.restore();
}

// ---------- paint bucket ----------
// fills the area under (x,y) on the paint layer. Outlines on the colouring page count as walls.
export function floodFill(paint, lines, x, y, color, tol = 40) {
  const W = paint.canvas.width, H = paint.canvas.height;
  x = Math.floor(x); y = Math.floor(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return null;
  const img = paint.getImageData(0, 0, W, H), d = img.data;
  const wall = lines ? lines.getImageData(0, 0, W, H).data : null;
  const i0 = (y * W + x) * 4;
  if (wall && wall[i0 + 3] > 120) return null;
  const tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2], ta = d[i0 + 3];
  const [fr, fg, fb] = hexToRgb(color);
  if (ta > 250 && Math.abs(tr - fr) + Math.abs(tg - fg) + Math.abs(tb - fb) < 6) return null;
  const same = i => (!wall || wall[i + 3] <= 120) && Math.abs(d[i + 3] - ta) <= tol && (ta < 10 || Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) <= tol * 2);
  const seen = new Uint8Array(W * H), stack = [x, y];
  let minX = x, maxX = x, minY = y, maxY = y;
  while (stack.length) {
    const sy = stack.pop(), sx0 = stack.pop();
    let sx = sx0;
    while (sx >= 0 && !seen[sy * W + sx] && same((sy * W + sx) * 4)) sx--;
    sx++;
    let up = false, down = false;
    while (sx < W && !seen[sy * W + sx] && same((sy * W + sx) * 4)) {
      seen[sy * W + sx] = 1;
      if (sx < minX) minX = sx; if (sx > maxX) maxX = sx; if (sy < minY) minY = sy; if (sy > maxY) maxY = sy;
      if (sy > 0) { const u = !seen[(sy - 1) * W + sx] && same(((sy - 1) * W + sx) * 4); if (u && !up) { stack.push(sx, sy - 1); up = true; } else if (!u) up = false; }
      if (sy < H - 1) { const dn = !seen[(sy + 1) * W + sx] && same(((sy + 1) * W + sx) * 4); if (dn && !down) { stack.push(sx, sy + 1); down = true; } else if (!dn) down = false; }
      sx++;
    }
  }
  // paint the area, plus one pixel around it so there are no white gaps next to soft edges
  for (let yy = Math.max(0, minY - 1); yy <= Math.min(H - 1, maxY + 1); yy++) for (let xx = Math.max(0, minX - 1); xx <= Math.min(W - 1, maxX + 1); xx++) {
    const k = yy * W + xx;
    const hit = seen[k] || (xx > 0 && seen[k - 1]) || (xx < W - 1 && seen[k + 1]) || (yy > 0 && seen[k - W]) || (yy < H - 1 && seen[k + W]);
    if (hit) { const i = k * 4; d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = 255; }
  }
  paint.putImageData(img, 0, 0, Math.max(0, minX - 1), Math.max(0, minY - 1), maxX - minX + 3, maxY - minY + 3);
  return { x: Math.max(0, minX - 1), y: Math.max(0, minY - 1), w: Math.min(W, maxX + 2) - Math.max(0, minX - 1), h: Math.min(H, maxY + 2) - Math.max(0, minY - 1) };
}

export const FONTS = [
  { id: 'round', name: 'Round', css: '800 {s}px "Baloo 2", "Nunito", system-ui, sans-serif' },
  { id: 'hand', name: 'Handwriting', css: '600 {s}px "Comic Sans MS", "Chalkboard SE", "Marker Felt", cursive' },
  { id: 'fancy', name: 'Fancy', css: 'italic 700 {s}px Georgia, "Times New Roman", serif' },
  { id: 'type', name: 'Typewriter', css: '700 {s}px "Courier New", Courier, monospace' },
];
