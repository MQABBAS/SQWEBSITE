// 📷 Photo mode: freeze the world, zoom in, pick a filter, turn your hero, and snap. The photo
// becomes a postcard in 📱 Phone ▸ Photos (the newest 12 are kept) and can be saved to the device.
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { toast } from '../ui/Toast.js';

export const FILTERS = [
  { id: 'none', name: 'Normal', icon: '📷', css: '' },
  { id: 'warm', name: 'Warm', icon: '🌅', css: 'sepia(.25) saturate(1.25)' },
  { id: 'cool', name: 'Cool', icon: '❄️', css: 'hue-rotate(-12deg) saturate(1.1) brightness(1.03)' },
  { id: 'pop', name: 'Pop', icon: '🎨', css: 'saturate(1.55) contrast(1.1)' },
  { id: 'sepia', name: 'Old', icon: '📜', css: 'sepia(.85) contrast(.95)', vignette: true },
  { id: 'bw', name: 'B&W', icon: '🎞️', css: 'grayscale(1) contrast(1.1)', vignette: true },
  { id: 'dream', name: 'Dreamy', icon: '🌸', css: 'brightness(1.1) saturate(1.2) contrast(.9)' },
];
const MAX_KEEP = 12;

// the same filters done by hand on pixels (canvas filter support differs between browsers)
function applyFilter(img, id) {
  const d = img.data, n = d.length;
  for (let i = 0; i < n; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    if (id === 'warm') { r = r * 1.08 + 10; g = g * 1.02 + 3; b = b * 0.88; }
    else if (id === 'cool') { r = r * 0.92; b = b * 1.1 + 8; }
    else if (id === 'pop') { r = y + (r - y) * 1.55; g = y + (g - y) * 1.55; b = y + (b - y) * 1.55; r = (r - 128) * 1.1 + 128; g = (g - 128) * 1.1 + 128; b = (b - 128) * 1.1 + 128; }
    else if (id === 'sepia') { const R = r * 0.393 + g * 0.769 + b * 0.189, G = r * 0.349 + g * 0.686 + b * 0.168, B = r * 0.272 + g * 0.534 + b * 0.131; r = R * 0.9 + 12; g = G * 0.9 + 10; b = B * 0.9 + 6; }
    else if (id === 'bw') { r = g = b = (y - 128) * 1.1 + 128; }
    else if (id === 'dream') { r = r * 0.88 + 255 * 0.14; g = g * 0.85 + 230 * 0.14; b = b * 0.88 + 245 * 0.14; }
    d[i] = r < 0 ? 0 : r > 255 ? 255 : r; d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g; d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }
  return img;
}

// turn the game picture into a finished postcard canvas
export function makePhoto(source, filter, caption, W = 960) {
  const H = Math.round(W * source.height / source.width);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.drawImage(source, 0, 0, W, H);
  const f = FILTERS.find(o => o.id === filter) || FILTERS[0];
  if (f.id !== 'none') x.putImageData(applyFilter(x.getImageData(0, 0, W, H), f.id), 0, 0);
  if (f.vignette || f.id === 'warm' || f.id === 'dream') {
    const g = x.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(30,15,0,${f.vignette ? 0.5 : 0.25})`);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
  }
  // a little label in the corner, like a real postcard
  x.font = `bold ${Math.round(W / 40)}px system-ui, sans-serif`; x.textAlign = 'right'; x.textBaseline = 'bottom';
  x.lineWidth = 4; x.strokeStyle = 'rgba(74,59,42,.85)'; x.fillStyle = '#FFF6E5';
  x.strokeText(caption, W - 14, H - 10); x.fillText(caption, W - 14, H - 10);
  return c;
}

export function photos() { return (Save.data.photos ||= []); }
export function keepPhoto(canvas, meta) {
  const t = document.createElement('canvas'); t.width = 480; t.height = Math.round(480 * canvas.height / canvas.width);
  t.getContext('2d').drawImage(canvas, 0, 0, t.width, t.height);
  const list = photos();
  list.unshift({ id: Date.now().toString(36), at: Date.now(), ...meta, img: t.toDataURL('image/jpeg', 0.72) });
  if (list.length > MAX_KEEP) list.length = MAX_KEEP;
  Save.write();
  return list[0];
}
export function downloadLink(canvas, name) {
  return `<a class="btn small" download="${esc(name)}.jpg" href="${canvas.toDataURL('image/jpeg', 0.9)}">💾 Save to device</a>`;
}

// scene: the running WorldScene
export function openPhoto(scene) {
  const cv = scene.game.canvas, hud = scene.hud;
  let filter = 'none';
  scene.paused = true; if (hud) hud.style.visibility = 'hidden';
  const node = el(`<div class="screen overlay photo-ui">
    <div class="pm-top"><b>📷 Photo mode</b><span class="grow"></span><button class="btn small" data-a="close" aria-label="Close photo mode">✕</button></div>
    <div class="pm-vig" hidden></div>
    <div class="pm-bar">
      <label class="pm-zoom">🔍 <input type="range" min="1" max="2.2" step="0.05" value="1" aria-label="Zoom"></label>
      <div class="pm-filters">${FILTERS.map(f => `<button class="pm-f ${f.id === 'none' ? 'on' : ''}" data-f="${f.id}"><span>${f.icon}</span>${f.name}</button>`).join('')}</div>
      <div class="pm-acts"><button class="btn small" data-a="turn">🔄 Turn</button><button class="btn big gold pm-snap" data-a="snap" aria-label="Take the photo">📸</button></div>
    </div></div>`);
  const vig = node.querySelector('.pm-vig'), zoom = node.querySelector('input');
  const setFilter = id => {
    filter = id; const f = FILTERS.find(o => o.id === id);
    cv.style.filter = f.css; vig.hidden = !f.vignette;
    node.querySelectorAll('.pm-f').forEach(b => b.classList.toggle('on', b.dataset.f === id));
  };
  zoom.addEventListener('input', () => { scene.zoom = +zoom.value; });
  node.addEventListener('wheel', e => { e.preventDefault(); zoom.value = Math.max(1, Math.min(2.2, +zoom.value - e.deltaY * 0.002)); scene.zoom = +zoom.value; }, { passive: false });
  const close = () => { cv.style.filter = ''; scene.zoom = 1; scene.paused = false; if (hud) hud.style.visibility = ''; UI.close(node); };
  node.addEventListener('click', e => {
    const f = e.target.closest('[data-f]')?.dataset.f; if (f) { Audio.sfx('click'); setFilter(f); return; }
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'close') { Audio.sfx('boop'); close(); }
    else if (a === 'turn') { scene.me.facing = -(scene.me.facing || 1); Audio.sfx('boop'); }
    else if (a === 'snap') snap();
  });
  const snap = () => {
    Audio.sfx('whoosh');
    const M = scene.M, when = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    const pic = makePhoto(cv, filter, `🍌 Banana World · ${M.name} ${M.flag || ''} · ${when}`);
    keepPhoto(pic, { map: M.id, place: M.name, filter });
    const flash = el('<div class="pm-flash"></div>'); node.appendChild(flash); setTimeout(() => flash.remove(), 500);
    const done = el(`<div class="screen overlay"><div class="panel center has-close pm-done"><button class="close-x" aria-label="Close">✕</button><h2>📮 New postcard!</h2>
      <img class="pm-pic" alt="Your photo" src="${pic.toDataURL('image/jpeg', 0.85)}"><p class="center muted">Kept in 📱 Phone ▸ Photos.</p>
      <div class="row">${downloadLink(pic, `banana-world-${M.id}`)}<button class="btn small green" data-a="more">📷 Another</button><button class="btn small" data-a="done">✅ Done</button></div></div></div>`);
    done.addEventListener('click', e => {
      if (e.target.closest('a')) return;
      const b = e.target.closest('button'); if (!b) return;
      UI.close(done); if (b.dataset.a !== 'more') close();
    });
    setTimeout(() => UI.overlay(done), 350);
  };
  UI.overlay(node);
  toast('📷 Zoom, pick a filter, then tap 📸!');
}

// 📱 the Phone's Photos app
export function photosHtml() {
  const list = photos();
  if (!list.length) return '<p class="ph-note">No photos yet! Tap 📷 while you walk around Banana Island or Lahore to take one.</p>';
  return `<p class="ph-note">Your newest ${MAX_KEEP} photos are kept here as postcards.</p><div class="ph-photos">${list.map(p => `<figure class="ph-photo"><img src="${p.img}" alt="Photo in ${esc(p.place || '')}"><figcaption>${esc(p.place || '')} · ${new Date(p.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} <a download="banana-world-${esc(p.id)}.jpg" href="${p.img}" aria-label="Save to device">💾</a> <button class="ph-del" data-del="${esc(p.id)}" aria-label="Delete photo">🗑️</button></figcaption></figure>`).join('')}</div>`;
}
export function deletePhoto(id) { const l = photos(), i = l.findIndex(p => p.id === id); if (i >= 0) { l.splice(i, 1); Save.write(); } }
