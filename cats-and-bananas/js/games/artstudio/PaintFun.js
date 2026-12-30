// ✨ Fun things to do with a finished painting: bring it to life, or turn it into a jigsaw.
import { el, UI } from '../../ui/UIManager.js';
import { Audio } from '../../core/Audio.js';
import { toast } from '../../ui/Toast.js';

const MOVES = [
  { id: 'wobble', icon: '🍮', name: 'Wobble' }, { id: 'bounce', icon: '🏀', name: 'Bounce' }, { id: 'dance', icon: '💃', name: 'Dance' },
  { id: 'float', icon: '🎈', name: 'Float' }, { id: 'spin', icon: '🌀', name: 'Flip' }, { id: 'party', icon: '🎉', name: 'Party' },
];

// full: the painting on its paper · cut: only what you drew (paper removed)
export function bringToLife(full, cut) {
  let move = 'wobble', useCut = !!cut, raf = 0, t0 = performance.now();
  const node = el(`<div class="screen overlay pt-life"><div class="panel center pt-lifep">
    <canvas class="pt-lifec"></canvas>
    <div class="pt-row">${MOVES.map(m => `<button class="gd-b bk-b ${m.id === move ? 'on' : ''}" data-m="${m.id}">${m.icon}<span>${m.name}</span></button>`).join('')}</div>
    <div class="pt-row">${cut ? `<button class="gd-b bk-b" data-a="cut">${useCut ? '📄<span>Show the paper</span>' : '✂️<span>Cut it out</span>'}</button>` : ''}<button class="btn green" data-x>Done</button></div>
  </div></div>`);
  const c = node.querySelector('canvas'), ctx = c.getContext('2d');
  const conf = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), v: 0.1 + Math.random() * 0.25, h: Math.random() * 360, s: 4 + Math.random() * 6, r: Math.random() * 6 }));
  const frame = now => {
    const t = (now - t0) / 1000, dpr = Math.min(2, devicePixelRatio || 1);
    const W = c.clientWidth, H = c.clientHeight; if (c.width !== W * dpr) { c.width = W * dpr; c.height = H * dpr; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, move === 'party' ? '#3B2A6B' : '#BDE8FF'); g.addColorStop(1, move === 'party' ? '#7A3B8C' : '#FFF6E5'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const img = useCut ? cut : full, k = Math.min(W * 0.7 / img.width, H * 0.7 / img.height), iw = img.width * k, ih = img.height * k;
    let x = W / 2, y = H / 2, sx = 1, sy = 1, rot = 0, lift = 0;
    if (move === 'wobble') { sx = 1 + Math.sin(t * 7) * 0.07; sy = 1 - Math.sin(t * 7) * 0.07; rot = Math.sin(t * 3.5) * 0.04; }
    if (move === 'bounce') { const ph = (t * 1.6) % 1, hop = Math.abs(Math.sin(ph * Math.PI)); lift = hop * H * 0.14; const sq = ph < 0.08 || ph > 0.92 ? 0.12 : 0; sx = 1 + sq; sy = 1 - sq; }
    if (move === 'dance') { rot = Math.sin(t * 4) * 0.18; lift = Math.abs(Math.sin(t * 4)) * H * 0.05; x += Math.sin(t * 2) * W * 0.06; }
    if (move === 'float') { lift = H * 0.04 + Math.sin(t * 1.3) * H * 0.04; rot = Math.sin(t * 0.9) * 0.06; x += Math.sin(t * 0.7) * W * 0.04; }
    if (move === 'spin') { sx = Math.cos(t * 2.4); }
    if (move === 'party') { rot = Math.sin(t * 6) * 0.08; const p = 1 + Math.abs(Math.sin(t * 6)) * 0.06; sx = sy = p; }
    // shadow
    ctx.fillStyle = 'rgba(40,20,0,.16)'; ctx.beginPath(); ctx.ellipse(x, y + ih / 2 + 10, iw * 0.4 * (1 - lift / H), 10, 0, 0, 6.283); ctx.fill();
    if (move === 'float') { ctx.strokeStyle = 'rgba(74,59,42,.6)'; ctx.lineWidth = 1.5; for (const [bx, col] of [[-0.3, '#FF6B8B'], [0, '#FFD84D'], [0.3, '#5BC0FF']]) { const tx = x + bx * iw, ty = y - lift - ih / 2 - 70 + Math.sin(t * 2 + bx * 9) * 6; ctx.beginPath(); ctx.moveTo(x + bx * iw * 0.6, y - lift - ih / 2); ctx.lineTo(tx, ty + 24); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(tx, ty, 20, 25, 0, 0, 6.283); ctx.fill(); } }
    ctx.save(); ctx.translate(x, y - lift); ctx.rotate(rot); ctx.scale(sx, sy);
    if (!useCut) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(-iw / 2 + 5, -ih / 2 + 7, iw, ih); }
    ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
    ctx.restore();
    if (move === 'party' || move === 'dance') for (const p of conf) { p.y = (p.y + p.v * 0.016) % 1.05; ctx.save(); ctx.translate(p.x * W + Math.sin(t * 2 + p.r) * 10, p.y * H); ctx.rotate(t * 3 + p.r); ctx.fillStyle = `hsl(${p.h},90%,60%)`; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); }
    raf = requestAnimationFrame(frame);
  };
  node.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.m) { move = b.dataset.m; Audio.sfx(move === 'bounce' ? 'boing' : 'magic'); node.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b)); }
    if (b.dataset.a === 'cut') { useCut = !useCut; b.innerHTML = useCut ? '📄<span>Show the paper</span>' : '✂️<span>Cut it out</span>'; Audio.sfx('chop'); }
    if (b.hasAttribute('data-x')) { cancelAnimationFrame(raf); UI.close(node); }
  });
  UI.overlay(node); Audio.sfx('magic');
  raf = requestAnimationFrame(frame);
  return node;
}

// 🧩 a sliding-swap jigsaw: tap two pieces to swap them until the picture is whole
export function jigsaw(img, { little, onWin } = {}) {
  const sizes = little ? [[2, 2], [3, 2], [4, 3]] : [[3, 2], [4, 3], [6, 4]];
  let [cols, rows] = sizes[little ? 1 : 1], order = [], pick = -1, moves = 0, won = false;
  const node = el(`<div class="screen overlay"><div class="panel center pt-jigp">
    <h2>🧩 Jigsaw</h2>
    <div class="pt-row">${sizes.map(([c, r], i) => `<button class="gd-b bk-b ${i === 1 ? 'on' : ''}" data-n="${i}">${c * r}<span>pieces</span></button>`).join('')}</div>
    <div class="pt-jig"></div>
    <p class="pt-jmsg muted">Tap two pieces to swap them.</p>
    <button class="btn green" data-x>Done</button>
  </div></div>`);
  const box = node.querySelector('.pt-jig'), msg = node.querySelector('.pt-jmsg');
  const build = () => {
    won = false; moves = 0; pick = -1;
    const n = cols * rows; order = [...Array(n).keys()];
    do { for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } } while (order.every((v, i) => v === i));
    const maxW = Math.min(innerWidth * 0.8, 620), maxH = Math.max(150, Math.min(innerHeight * 0.55, innerHeight - 210)), k = Math.min(maxW / img.width, maxH / img.height), tw = img.width * k / cols, th = img.height * k / rows;
    box.style.gridTemplateColumns = `repeat(${cols}, ${tw}px)`; box.innerHTML = '';
    for (let i = 0; i < n; i++) { const cv = document.createElement('canvas'); cv.width = Math.round(tw * 2); cv.height = Math.round(th * 2); cv.style.width = tw + 'px'; cv.style.height = th + 'px'; cv.dataset.i = i; box.appendChild(cv); }
    paint(); msg.textContent = 'Tap two pieces to swap them.';
  };
  const paint = () => {
    const pw = img.width / cols, ph = img.height / rows;
    [...box.children].forEach((cv, i) => {
      const p = order[i], ctx = cv.getContext('2d');
      ctx.drawImage(img, (p % cols) * pw, Math.floor(p / cols) * ph, pw, ph, 0, 0, cv.width, cv.height);
      cv.classList.toggle('pick', i === pick); cv.classList.toggle('good', won || p === i);
    });
  };
  box.addEventListener('click', e => {
    const cv = e.target.closest('canvas'); if (!cv || won) return;
    const i = +cv.dataset.i;
    if (pick < 0) { pick = i; Audio.sfx('tap'); }
    else if (pick === i) pick = -1;
    else { [order[pick], order[i]] = [order[i], order[pick]]; pick = -1; moves++; Audio.sfx(order[i] === i ? 'pop' : 'tap'); if (order.every((v, k) => v === k)) { won = true; Audio.sfx('fanfare'); msg.textContent = `🎉 You did it in ${moves} moves!`; onWin?.(cols * rows); } }
    paint();
  });
  node.addEventListener('click', e => {
    const b = e.target.closest('[data-n]'); if (b) { [cols, rows] = sizes[+b.dataset.n]; node.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x === b)); build(); }
    if (e.target.closest('[data-x]')) UI.close(node);
  });
  UI.overlay(node); build();
  return node;
}
export { toast };
