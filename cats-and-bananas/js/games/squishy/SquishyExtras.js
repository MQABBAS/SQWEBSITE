// 🧸 Squishy Studio extras: sound styles, drawing your own shape, painting on it, the play date,
// the photo booth (and album), daily quests and share codes. Each panel takes the scene.
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, text } from '../../core/Renderer.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Platform } from '../../platform/Platform.js';
import * as Q from './Squishy.js';
import { drawSquishy, drawStill, drawPhoto } from './SquishyArt.js';

// ---------- 🎵 squish sounds ----------
// kind: 'squish' (pressed) | 'release' (let go) | 'stretch'
export function sound(sq, kind, v = 1) {
  const T = (f, d, o) => Audio.tone(f, d, o), N = (d, o) => Audio.noise(d, o);
  switch (sq.sound) {
    case 'quiet':
      if (kind === 'squish') N(0.18, { vol: 0.05 * v, freq: 400, slide: 0.6 });
      else if (kind === 'release') N(0.25, { vol: 0.035 * v, freq: 350, slide: 1.4 });
      return;
    case 'squeak':
      if (kind === 'squish') T(880, 0.14, { type: 'square', vol: 0.06 * v, slide: 1.45 });
      else if (kind === 'release') { T(1250, 0.1, { type: 'square', vol: 0.055 * v, slide: 0.7 }); T(1000, 0.08, { type: 'square', vol: 0.04 * v, delay: 0.09, slide: 1.3 }); }
      else T(700, 0.25, { type: 'square', vol: 0.05, slide: 1.6 });
      return;
    case 'slime':
      if (kind === 'squish') { N(0.35, { vol: 0.2 * v, freq: 260, q: 3, slide: 0.6 }); T(110, 0.3, { type: 'sine', vol: 0.1 * v, slide: 0.7 }); }
      else if (kind === 'release') { N(0.5, { vol: 0.13 * v, freq: 300, q: 4, slide: 1.8 }); T(90, 0.4, { type: 'sine', vol: 0.08 * v, slide: 1.6 }); }
      else N(0.45, { vol: 0.12, freq: 220, q: 3, slide: 2 });
      return;
    case 'pop':
      if (kind === 'squish') T(520, 0.06, { type: 'sine', vol: 0.14 * v, slide: 2 });
      else if (kind === 'release') { T(950, 0.05, { type: 'sine', vol: 0.2 * v, slide: 2.4 }); N(0.04, { vol: 0.1 * v, freq: 3000, filter: 'highpass' }); T(1300, 0.04, { type: 'sine', vol: 0.12 * v, delay: 0.08, slide: 2 }); }
      else T(420, 0.1, { type: 'sine', vol: 0.1, slide: 3 });
      return;
    case 'boing':
      if (kind === 'squish') T(190, 0.18, { type: 'triangle', vol: 0.14 * v, slide: 0.55 });
      else if (kind === 'release') T(140, 0.5, { type: 'triangle', vol: 0.22 * v, slide: 3.6 });
      else T(240, 0.3, { type: 'triangle', vol: 0.12, slide: 2 });
      return;
  }
  // classic: depends on the squish
  const t = sq.texture;
  if (kind === 'squish') {
    N(0.22, { vol: 0.22 * v, freq: t === 'jelly' ? 900 : 500, q: 1.2, slide: 0.5 });
    if (t === 'jelly') T(320, 0.18, { type: 'sine', vol: 0.12 * v, slide: 0.6 });
  } else if (kind === 'release') {
    if (t === 'jelly') T(200, 0.35, { type: 'triangle', vol: 0.22 * v, slide: 2.6 });
    else if (t === 'slow' || t === 'mega') N(0.6, { vol: 0.08 * v, freq: 380, slide: 1.6 });
    else { N(0.14, { vol: 0.14 * v, freq: 700, slide: 1.5 }); T(260, 0.15, { vol: 0.1 * v, slide: 1.8 }); }
  } else T(300, 0.3, { type: 'triangle', vol: 0.1, slide: 1.8 });
}

// ---------- panel helpers ----------
function panel(sc, cls, title, body) {
  const node = el(`<div class="screen overlay sq-studio ${cls}"><div class="panel">
    <div class="sq-dtop"><h2>${title}</h2><span class="grow"></span><button class="gd-b round" data-x aria-label="Close">✕</button></div>${body}</div></div>`);
  let raf = 0;
  const close = () => { cancelAnimationFrame(raf); raf = -1; sc.panelStop = null; UI.close(node); };
  node.querySelector('[data-x]').onclick = () => { Audio.sfx('boop'); close(); };
  // a little animation loop for the panel's canvas, stopped when it closes
  const loop = fn => { const t0 = performance.now(); const go = () => { if (raf < 0) return; fn((performance.now() - t0) / 1000); raf = requestAnimationFrame(go); }; go(); };
  sc.panelStop?.(); sc.panelStop = close;
  UI.overlay(node);
  return { node, close, loop };
}
// a pointer's spot on a canvas, in the canvas's own pixels
const padPt = (cv, e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
function padBg(ctx, W, H) {
  ctx.fillStyle = '#FFFDF6'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(74,59,42,.12)';
  for (let y = 20; y < H; y += 30) for (let x = 20; x < W; x += 30) { ell(ctx, x, y, 1.6, 1.6); ctx.fill(); }
}

// ---------- ✏️ draw your own squishy ----------
export function openDrawShape(sc) {
  const W = 480, H = 360;
  const { node, close, loop } = panel(sc, 'sq-drawp', '✏️ Draw a squishy', `<div class="sq-sbody">
      <canvas class="sq-pad" width="${W}" height="${H}"></canvas>
      <div class="sq-side">
        <p class="sq-tip">Draw <b>one big loop</b>, like drawing a circle, and join the end back to the start. Any shape you like: a ghost, a fish, a blob!</p>
        <button class="gd-b" data-clear>🧽 Start again</button>
        <button class="gd-b sq-go" data-use disabled>✅ Squish it!</button>
      </div></div>`);
  const cv = node.querySelector('canvas'), ctx = cv.getContext('2d'), tip = node.querySelector('.sq-tip'), use = node.querySelector('[data-use]');
  let raw = [], drawing = null, res = null;
  const preview = () => res?.ok && { ...sc.sq, shape: 'custom', custom: res.custom, acc: undefined, doodle: undefined };
  cv.onpointerdown = e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* synthetic */ } drawing = e.pointerId; raw = [padPt(cv, e)]; res = null; use.disabled = true; Audio.sfx('click'); };
  cv.onpointermove = e => {
    if (drawing !== e.pointerId) return;
    const p = padPt(cv, e), q = raw[raw.length - 1];
    if (Math.hypot(p.x - q.x, p.y - q.y) > 3 && raw.length < 600) raw.push(p);
  };
  cv.onpointerup = cv.onpointercancel = e => {
    if (drawing !== e.pointerId) return; drawing = null;
    res = Q.shapeFromDrawing(raw);
    if (!res.ok) {
      Audio.sfx('oops');
      tip.innerHTML = res.why === 'short' ? '🤏 That one is a bit small. Draw a <b>bigger</b> loop!' : '➰ Join your line up into a <b>loop</b>, like a circle, so it has an inside to squish.';
      return;
    }
    Audio.sfx('magic'); use.disabled = false;
    tip.innerHTML = res.fixed ? '✨ Your lines crossed, so I tidied the shape up. Like it? Tap <b>Squish it!</b>' : '😍 Great shape! Tap <b>Squish it!</b> or draw again.';
  };
  node.querySelector('[data-clear]').onclick = () => { raw = []; res = null; use.disabled = true; Audio.sfx('boop'); tip.innerHTML = 'Draw <b>one big loop</b>, and join the end back to the start.'; };
  use.onclick = () => {
    if (!res?.ok) return;
    const sq = sc.sq; sq.shape = 'custom'; sq.custom = res.custom; sc.s.lastCustom = res.custom;
    if (sq.name === Q.DEFAULT.name || /^Bao/.test(sq.name)) sq.name = Q.nameFor(sq);
    sc.build(); sc.updateHud(); sc.fillOpts(); Save.write(); close();
    Audio.sfx('bigpop'); sc.mood = 'happy'; sc.moodT = 1;
    toast('✏️ Your drawing is a squishy now! Squeeze it, then 💾 save it to your shelf.', 'good');
  };
  loop(t => {
    padBg(ctx, W, H);
    const pv = preview();
    if (pv && !drawing) {
      const R = 110, k = 1 + Math.sin(t * 6) * 0.03 * Math.exp(-t * 0.2);
      const pts = Q.outlineOf(pv, R).map(p => ({ x: W / 2 + p.x * k, y: H / 2 + p.y / k }));
      drawSquishy(ctx, pv, pts, { R, t, cx: W / 2, cy: H / 2, sx: k, sy: 1 / k, mood: 'happy' });
    }
    if (raw.length > 1 && (drawing || !pv)) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = drawing ? '#FF6B8B' : 'rgba(255,107,139,.4)';
      ctx.beginPath(); ctx.moveTo(raw[0].x, raw[0].y); for (const p of raw) ctx.lineTo(p.x, p.y); ctx.stroke();
      // the start dot, so you know where to join up
      ctx.fillStyle = '#3FBF6B'; ell(ctx, raw[0].x, raw[0].y, 9, 9); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
    }
    if (!raw.length) text(ctx, '✏️ Draw here!', W / 2, H / 2, { size: 30, color: '#FFB3D1' });
  });
}

// ---------- 🖍️ paint on your squishy ----------
export function openPaint(sc) {
  const W = 480, H = 360, CX = W / 2, CY = H / 2 + 8;
  const work = Q.clean(sc.sq);
  work.doodle = (work.doodle || []).map(d => ({ ...d }));
  const R = Math.min(125, 125 / Math.max(1, ...Q.outlineOf(work, 1).map(p => Math.max(Math.abs(p.x) / 1.75, Math.abs(p.y) / 1.25))));
  let ink = 0, brush = 1, cur = null, raw = [];
  const { node, close, loop } = panel(sc, 'sq-paintp', '🖍️ Paint on it', `<div class="sq-sbody">
      <canvas class="sq-pad" width="${W}" height="${H}"></canvas>
      <div class="sq-side">
        <div class="sq-inks">${Q.INKS.map((c, i) => `<button data-ink="${i}" style="background:${c}" aria-label="Colour ${i + 1}"></button>`).join('')}</div>
        <div class="sq-brushes">${Q.BRUSHES.map((b, i) => `<button data-brush="${i}" aria-label="Brush ${i + 1}"><i style="width:${6 + i * 7}px;height:${6 + i * 7}px"></i></button>`).join('')}</div>
        <div class="sq-row"><button class="gd-b" data-undo>↩️ <span>Undo</span></button><button class="gd-b" data-wipe>🧽 <span>Clear</span></button></div>
        <button class="gd-b sq-go" data-done>✅ Done</button>
        <small class="sq-left"></small>
      </div></div>`);
  const cv = node.querySelector('canvas'), ctx = cv.getContext('2d');
  const sync = () => {
    node.querySelectorAll('[data-ink]').forEach(b => b.classList.toggle('on', +b.dataset.ink === ink));
    node.querySelectorAll('[data-brush]').forEach(b => { b.classList.toggle('on', +b.dataset.brush === brush); b.querySelector('i').style.background = Q.INKS[ink]; });
    node.querySelector('.sq-left').textContent = `🖍️ ${Math.max(0, Q.DOODLE_MAX - Q.doodlePoints(work))} paint left`;
  };
  node.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ink) { ink = +b.dataset.ink; Audio.sfx('tap'); }
    else if (b.dataset.brush) { brush = +b.dataset.brush; Audio.sfx('tap'); }
    else if (b.dataset.undo != null) { work.doodle.pop(); Audio.sfx('boop'); }
    else if (b.dataset.wipe != null) { work.doodle = []; Audio.sfx('splash'); }
    else if (b.dataset.done != null) {
      if (work.doodle.length) sc.sq.doodle = work.doodle; else delete sc.sq.doodle;
      Save.write(); sc.fillOpts(); close(); Audio.sfx('chime');
      if (work.doodle.length) toast('🖍️ Lovely! Your paint squishes with it. 💾 Save it to keep it.', 'good');
      return;
    }
    sync();
  });
  const toR = p => ({ x: (p.x - CX) / R, y: (p.y - CY) / R });
  cv.onpointerdown = e => {
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
    if (Q.doodlePoints(work) >= Q.DOODLE_MAX) { Audio.sfx('oops'); toast('🖍️ That\'s lots of paint! Undo or clear some to add more.'); return; }
    raw = [toR(padPt(cv, e))]; cur = Q.makeStroke(work, ink, brush, raw); work.doodle.push(cur); cur.pid = e.pointerId; Audio.sfx('click');
  };
  cv.onpointermove = e => {
    if (!cur || cur.pid !== e.pointerId) return;
    const p = toR(padPt(cv, e)), q = raw[raw.length - 1];
    if (Math.hypot(p.x - q.x, p.y - q.y) < 0.03) return;
    raw.push(p);
    const i = work.doodle.indexOf(cur), room = Q.DOODLE_MAX - (Q.doodlePoints(work) - cur.p.length / 4);
    if (raw.length > room) return;
    const n = Q.makeStroke({ doodle: [] }, ink, brush, raw); n.pid = cur.pid; work.doodle[i] = cur = n;
    sync();
  };
  cv.onpointerup = cv.onpointercancel = e => { if (cur?.pid === e.pointerId) { delete cur.pid; cur = null; sync(); } };
  sync();
  loop(t => {
    padBg(ctx, W, H);
    ctx.fillStyle = 'rgba(74,59,42,.15)'; ell(ctx, CX, CY + R * 0.95, R * 1.1, 14); ctx.fill();
    drawStill(ctx, work, CX, CY, R, t * 0.3, 'idle', '#FFFDF6');
  });
}

// ---------- 🐾 play date ----------
export class PlayDate {
  constructor(sc) {
    this.sc = sc; this.t = 0; this.grab = null; this.hits = new Map();
    const s = sc.s, me = Q.clean(sc.sq);
    const others = Q.sortedShelf(s).filter(x => x.id !== s.curId).slice(0, 2).map(x => Q.clean(x));
    // not enough on the shelf? some visitors come round
    const visitors = [{ shape: 'mochi', color: 'mint', face: 'happy', name: 'Visitor Mochi' }, { shape: 'heart', color: 'lilac', face: 'love', name: 'Visitor Heart' }];
    while (others.length < 2) others.push(Q.clean({ ...visitors[others.length], texture: 'jelly' }));
    const v = sc.game.view;
    this.bodies = [me, ...others].map((sq, i) => {
      const r = 56 * Q.item('size', sq.size).s;
      return { sq, r, x: v.w * (0.3 + i * 0.2), y: v.h * 0.25 - i * 40, vx: (i - 1) * 120, vy: 0, sqA: 0.3, ph: 0, mood: 'idle', moodT: 0 };
    });
  }
  get W() { return this.sc.game.view.w; }
  get floor() { return this.sc.stage().y + this.sc.R * 0.92 + 22; }
  local(e) { return this.sc.game.toVirtual(e.clientX, e.clientY); }
  down(e) {
    const p = this.local(e);
    const b = [...this.bodies].reverse().find(b => Math.hypot(p.x - b.x, p.y - b.y) < b.r * 1.15);
    if (!b) { this.jump(); return; }
    this.sc.game.canvas.setPointerCapture?.(e.pointerId);
    this.grab = { id: e.pointerId, b, dx: b.x - p.x, dy: b.y - p.y, hist: [{ ...p, t: performance.now() }] };
    b.mood = 'squish'; b.moodT = 0.3; b.sqA = 0.18; sound(b.sq, 'squish', 0.6);
  }
  move(e) {
    const g = this.grab; if (!g || g.id !== e.pointerId) return;
    const p = this.local(e); g.hist.push({ ...p, t: performance.now() }); if (g.hist.length > 6) g.hist.shift();
    g.b.x = p.x + g.dx; g.b.y = Math.min(this.floor - g.b.r, p.y + g.dy); g.b.vx = 0; g.b.vy = 0;
  }
  up(e) {
    const g = this.grab; if (!g || g.id !== e.pointerId) return;
    this.grab = null;
    const h = g.hist, a = h[0], z = h[h.length - 1], dt = Math.max(0.016, (z.t - a.t) / 1000);
    const cap = v => Math.max(-2200, Math.min(2200, v));
    g.b.vx = cap((z.x - a.x) / dt); g.b.vy = cap((z.y - a.y) / dt);
    g.b.mood = 'stretch'; g.b.moodT = 0.5;
    if (Math.hypot(g.b.vx, g.b.vy) > 500) { Audio.sfx('whoosh'); }
  }
  jump() {
    for (const b of this.bodies) { b.vy = -650 - Math.random() * 300; b.vx += (Math.random() - 0.5) * 400; b.mood = 'happy'; b.moodT = 0.8; }
    Audio.sfx('boing'); Platform.haptic('light');
  }
  impact(b, speed, other = false) {
    b.sqA = Math.min(0.42, Math.max(b.sqA, speed / 2600)); b.ph = 0; b.mood = 'squish'; b.moodT = 0.35;
    if (speed > 260) sound(b.sq, other ? 'squish' : 'release', Math.min(1, speed / 1400));
  }
  update(dt) {
    this.t += dt;
    const W = this.W, F = this.floor, bs = this.bodies, steps = 4, h = dt / steps;
    for (let s = 0; s < steps; s++) {
      for (const b of bs) {
        if (this.grab?.b === b) continue;
        b.vy += 1500 * h; b.x += b.vx * h; b.y += b.vy * h;
        if (b.y + b.r > F) { b.y = F - b.r; if (b.vy > 140) { this.impact(b, b.vy); b.vy *= -0.55; } else b.vy = 0; b.vx *= 1 - 4 * h; }
        if (b.y - b.r < 40) { b.y = 40 + b.r; b.vy = Math.abs(b.vy) * 0.5; }
        if (b.x - b.r < 0) { b.x = b.r; if (b.vx < -140) this.impact(b, -b.vx); b.vx = Math.abs(b.vx) * 0.7; }
        if (b.x + b.r > W) { b.x = W - b.r; if (b.vx > 140) this.impact(b, b.vx); b.vx = -Math.abs(b.vx) * 0.7; }
      }
      for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
        const a = bs[i], b = bs[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, min = (a.r + b.r) * 0.92;
        if (d >= min) continue;
        const nx = dx / d, ny = dy / d, over = min - d, ga = this.grab?.b === a, gb = this.grab?.b === b;
        const ka = ga ? 0 : gb ? 1 : 0.5, kb = gb ? 0 : ga ? 1 : 0.5;
        a.x -= nx * over * ka; a.y -= ny * over * ka; b.x += nx * over * kb; b.y += ny * over * kb;
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vn < 0) {
          const j2 = -(1.7) * vn / 2;
          if (!ga) { a.vx -= j2 * nx; a.vy -= j2 * ny; } if (!gb) { b.vx += j2 * nx; b.vy += j2 * ny; }
          if (-vn > 180) {
            this.impact(a, -vn, true); this.impact(b, -vn, true);
            const key = i * 10 + j, last = this.hits.get(key) || -1;
            if (this.t - last > 0.3) { this.hits.set(key, this.t); this.bounces = (this.bounces || 0) + 1; this.sc.quest('bounce'); this.burst((a.x + b.x) / 2, (a.y + b.y) / 2); }
          }
        }
      }
    }
    for (const b of bs) { b.sqA *= Math.exp(-5 * dt); b.ph += dt * 24; if (b.moodT > 0) { b.moodT -= dt; if (b.moodT <= 0) b.mood = 'idle'; } }
  }
  burst(x, y) {
    for (let i = 0; i < 5; i++) { const a = Math.random() * Math.PI * 2; this.sc.parts.push({ x, y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150 - 60, life: 0.8, kind: 'heart', size: 7 }); }
  }
  draw(ctx) {
    const F = this.floor;
    for (const b of this.bodies) {
      const s = b.sqA * Math.cos(b.ph), tilt = Math.max(-0.35, Math.min(0.35, b.vx / 3000));
      ctx.fillStyle = 'rgba(74,59,42,.16)'; const sh = Math.max(0.3, 1 - (F - b.y - b.r) / 400); ell(ctx, b.x, F + 4, b.r * sh, 8 * sh); ctx.fill();
      ctx.save(); ctx.translate(b.x, b.y + b.r); ctx.rotate(tilt); ctx.scale(1 + s, 1 - s);
      drawStill(ctx, b.sq, 0, -b.r, b.r, this.t, b.mood);
      ctx.restore();
    }
  }
}

// ---------- 📸 photo booth + album ----------
export function openPhoto(sc) {
  const W = 640, H = 480, s = sc.s;
  let bg = sc.photoBg || 'room', stk = 0, stickers = [], flash = 0, snapped = null;
  const { node, loop } = panel(sc, 'sq-photop', '📸 Photo booth', `<div class="sq-sbody">
      <canvas class="sq-pad" width="${W}" height="${H}"></canvas>
      <div class="sq-side">
        <div class="sq-bgs">${Q.BACKDROPS.map(b => `<button data-bg="${b.id}" title="${b.name}">${b.icon}</button>`).join('')}</div>
        <div class="sq-stks">${Q.STICKERS.map((x, i) => `<button data-stk="${i}">${x}</button>`).join('')}</div>
        <small class="sq-tip">Tap the picture to stick a sticker.</small>
        <div class="sq-row"><button class="gd-b" data-unstk>↩️ <span>Sticker</span></button><button class="gd-b" data-album>🖼️ <span>Album</span> <b class="sq-n"></b></button></div>
        <button class="gd-b sq-go" data-snap>📸 Snap!</button>
        <div class="sq-saved"></div>
      </div></div>`);
  const cv = node.querySelector('canvas'), ctx = cv.getContext('2d');
  const sync = () => {
    node.querySelectorAll('[data-bg]').forEach(b => b.classList.toggle('on', b.dataset.bg === bg));
    node.querySelectorAll('[data-stk]').forEach(b => b.classList.toggle('on', +b.dataset.stk === stk));
    node.querySelector('.sq-n').textContent = s.album.length ? `(${s.album.length})` : '';
  };
  node.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.bg) { bg = sc.photoBg = b.dataset.bg; Audio.sfx('tap'); }
    else if (b.dataset.stk) { stk = +b.dataset.stk; Audio.sfx('tap'); }
    else if (b.dataset.unstk != null) { stickers.pop(); Audio.sfx('boop'); }
    else if (b.dataset.album != null) { openAlbum(sc); return; }
    else if (b.dataset.snap != null) {
      const ph = Q.addPhoto(s, sc.sq, bg, stickers);
      Save.write(); flash = 1; Audio.sfx('click'); Audio.noise(0.12, { vol: 0.15, freq: 4000, filter: 'highpass' }); Platform.haptic('light');
      sc.quest('photo');
      // the picture file is made fresh, never kept in the save
      const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; drawPhoto(c2.getContext('2d'), W, H, ph, 0);
      snapped = c2.toDataURL('image/png');
      node.querySelector('.sq-saved').innerHTML = `<a class="btn small" download="${esc(sc.sq.name.replace(/[^\w -]+/g, '').trim() || 'squishy')}.png" href="${snapped}">💾 Save picture</a>`;
      toast('📸 Snap! It\'s in your 🖼️ album.', 'good');
    }
    sync();
  });
  cv.onpointerdown = e => {
    e.preventDefault();
    if (stickers.length >= Q.PHOTO_STICKERS) { Audio.sfx('oops'); toast(`⭐ ${Q.PHOTO_STICKERS} stickers is the most!`); return; }
    const p = padPt(cv, e); stickers.push([stk, p.x / W, p.y / H]); Audio.sfx('pop');
  };
  sync();
  loop(t => {
    drawPhoto(ctx, W, H, { bg, st: stickers }, t, sc.sq);
    if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash})`; ctx.fillRect(0, 0, W, H); flash = Math.max(0, flash - 0.06); }
  });
}
export function openAlbum(sc) {
  const s = sc.s;
  const node = el(`<div class="screen overlay sq-shelfp sq-albump"><div class="panel">
    <div class="sq-dtop"><h2>🖼️ Photo album</h2><span class="grow"></span><small>${s.album.length}/${Q.ALBUM_MAX}</small><button class="gd-b round" data-x aria-label="Close">✕</button></div>
    <div class="sq-grid"></div></div></div>`);
  const fill = () => {
    const g = node.querySelector('.sq-grid');
    g.innerHTML = s.album.length ? s.album.map((ph, i) => `<div class="sq-card" data-i="${i}"><canvas width="200" height="150"></canvas>
      <div class="sq-acts"><a class="btn small" data-dl download="squishy-photo-${i + 1}.png" href="#" aria-label="Save picture">💾</a><button class="btn small" data-del aria-label="Delete">🗑️</button></div></div>`).join('')
      : `<p class="sq-empty">No photos yet! Tap 📸 Snap! in the photo booth.</p>`;
    g.querySelectorAll('.sq-card').forEach(c => drawPhoto(c.querySelector('canvas').getContext('2d'), 200, 150, s.album[+c.dataset.i], 0));
  };
  node.addEventListener('click', e => {
    if (e.target.closest('[data-x]')) { Audio.sfx('boop'); UI.close(node); return; }
    const c = e.target.closest('.sq-card'); if (!c) return;
    const i = +c.dataset.i, dl = e.target.closest('[data-dl]');
    if (dl) { const c2 = document.createElement('canvas'); c2.width = 640; c2.height = 480; drawPhoto(c2.getContext('2d'), 640, 480, s.album[i], 0); dl.href = c2.toDataURL('image/png'); return; }
    if (e.target.closest('[data-del]')) { s.album.splice(i, 1); Save.write(); Audio.sfx('boop'); fill(); }
  });
  UI.overlay(node);   // first, so the canvases can draw text (stickers) once they're in the page
  fill();
}

// ---------- 🏆 daily quests ----------
export function openQuests(sc) {
  const s = sc.s;
  const { node } = panel(sc, 'sq-questp', '🏆 Today\'s quests', `<div class="sq-quests"></div><small class="sq-note">New quests every day. Finish one, then collect your coins!</small>`);
  const fill = () => {
    node.querySelector('.sq-quests').innerHTML = Q.todayQuests(s).map(q => `<div class="sq-quest ${q.claimed ? 'got' : ''}">
      <span class="sq-qi">${q.icon}</span><div class="sq-qt"><b>${esc(q.name)}</b><i class="sq-bar2"><i style="width:${(q.have / q.need) * 100}%"></i></i><small>${q.have}/${q.need}</small></div>
      ${q.claimed ? '<span class="sq-qdone">✅</span>' : q.done ? `<button class="gd-b sq-go" data-claim="${q.id}">🪙 +${q.coins}</button>` : `<span class="sq-qc">🪙 ${q.coins}</span>`}</div>`).join('');
  };
  node.addEventListener('click', e => {
    const b = e.target.closest('[data-claim]'); if (!b) return;
    const c = Q.claimQuest(s, b.dataset.claim);
    if (c) { Economy.add(c); Save.write(); Audio.sfx('coin'); Platform.haptic('medium'); toast(`🏆 +${c} 🪙`, 'good'); sc.updateHud(); }
    fill();
  });
  fill();
}

// ---------- 🔁 share codes ----------
export function openShare(sc) {
  const code = Q.shareCode(sc.sq);
  const { node, close } = panel(sc, 'sq-sharep', '🔁 Share code', `<div class="sq-share">
      <div><p>Give this code to a friend. They tap <b>Try it on</b> in their Squishy Studio to get a copy of <b>${esc(sc.sq.name)}</b>.</p>
        <textarea class="sq-code" readonly rows="3" aria-label="Your share code">${esc(code)}</textarea>
        <button class="gd-b" data-copy>📋 Copy code</button></div>
      <div><p>Got a code from a friend? Paste or type it here.</p>
        <textarea class="sq-in" rows="3" placeholder="SQ1-…" aria-label="Your friend's code"></textarea>
        <button class="gd-b sq-go" data-try>📥 Try it on</button></div>
    </div>`);
  sc.quest('share');
  const ta = node.querySelector('.sq-code');
  node.querySelector('[data-copy]').onclick = () => {
    ta.focus(); ta.select();
    const ok = () => { Audio.sfx('chime'); toast('📋 Copied! Send it to a friend.', 'good'); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code).then(ok, () => { try { document.execCommand('copy'); ok(); } catch { toast('Select the code and copy it.'); } });
    else { try { document.execCommand('copy'); ok(); } catch { toast('Select the code and copy it.'); } }
  };
  node.querySelector('[data-try]').onclick = () => {
    const sq = Q.readCode(node.querySelector('.sq-in').value);
    if (!sq) { Audio.sfx('oops'); toast('🤔 That code doesn\'t look right. Check every letter and try again!'); return; }
    const s = sc.s;
    s.cur = sq; s.curId = null; if (sq.custom) s.lastCustom = sq.custom;
    Save.write(); sc.build(); sc.updateHud(); close();
    Audio.sfx('magic'); sc.mood = 'happy'; sc.moodT = 1;
    toast(`🔁 ${sq.name} is here! 💾 Save it to keep it (new parts cost coins when you save).`, 'good');
    if (!sc.drawer) sc.openDrawer(); else sc.fillOpts();
  };
}

